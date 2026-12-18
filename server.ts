import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { LEVELS } from './src/game/levels.ts';
import {
  BOSSES,
  BRASS_PALETTES,
  DEFAULT_SAVE,
  HAT_OPTIONS,
  HEROES,
  OUTFIT_PALETTES,
  UPGRADE_CATALOG,
} from './src/game/types.ts';
import type {
  AudioUpgrades,
  BrassFinishId,
  HatId,
  HeroAppearance,
  HeroId,
  OutfitId,
  PlayerSaveData,
} from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DIST_DIR = path.resolve(__dirname, 'dist');
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  (Boolean(process.env.K_SERVICE) && fs.existsSync(path.resolve(DIST_DIR, 'index.html')));

const DATA_DIR =
  process.env.DATA_DIR || (IS_PROD ? '/tmp/himen-data' : path.resolve(__dirname, 'data'));
const STORE_PATH = path.resolve(DATA_DIR, 'game-store.json');

const PLAYER_ID_RE = /^[a-zA-Z0-9_-]{3,48}$/;
const VALID_HERO_IDS = new Set<string>(Object.keys(HEROES));
const VALID_HATS = new Map<string, number>(HAT_OPTIONS.map((h) => [h.id, h.cost]));
const VALID_OUTFITS = new Set<string>(Object.keys(OUTFIT_PALETTES));
const VALID_FINISHES = new Set<string>(Object.keys(BRASS_PALETTES));
const VALID_UPGRADES = new Map(UPGRADE_CATALOG.map((u) => [u.key, u]));

export interface StoredPlayerRecord {
  playerId: string;
  save: PlayerSaveData;
  unlockedHats: HatId[];
  updatedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  playerId: string;
  playerName: string;
  heroId: HeroId;
  levelIndex: number;
  levelName: string;
  bossName: string;
  score: number;
  perfectHits: number;
  maxCombo: number;
  coop: boolean;
  victory: boolean;
  createdAt: string;
}

interface StoreSchema {
  players: Record<string, StoredPlayerRecord>;
  leaderboard: LeaderboardEntry[];
}

function createEmptyStore(): StoreSchema {
  return {
    players: Object.create(null) as Record<string, StoredPlayerRecord>,
    leaderboard: [],
  };
}

function loadStore(): StoreSchema {
  try {
    if (!fs.existsSync(STORE_PATH)) return createEmptyStore();
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    const safePlayers = Object.create(null) as Record<string, StoredPlayerRecord>;
    if (parsed.players && typeof parsed.players === 'object') {
      for (const [k, v] of Object.entries(parsed.players)) {
        if (PLAYER_ID_RE.test(k) && v && typeof v === 'object') {
          safePlayers[k] = v;
        }
      }
    }
    return {
      players: safePlayers,
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 50) : [],
    };
  } catch {
    return createEmptyStore();
  }
}

let store: StoreSchema = loadStore();

function persistStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const serializable = {
      players: { ...store.players },
      leaderboard: store.leaderboard,
    };
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(serializable, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist game store:', err);
  }
}

const FORBIDDEN_IDS = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf']);

function getOrCreatePlayer(playerId: string): StoredPlayerRecord {
  if (Object.hasOwn(store.players, playerId)) {
    return store.players[playerId];
  }
  const fresh: StoredPlayerRecord = {
    playerId,
    save: {
      ...DEFAULT_SAVE,
      upgrades: { ...DEFAULT_SAVE.upgrades },
      p1Appearance: { ...DEFAULT_SAVE.p1Appearance },
      p2Appearance: { ...DEFAULT_SAVE.p2Appearance },
    },
    unlockedHats: ['none', 'cap'],
    updatedAt: new Date().toISOString(),
  };
  store.players[playerId] = fresh;
  persistStore();
  return fresh;
}

function validatePlayerId(req: Request, res: Response): string | null {
  const raw = req.params.playerId;
  if (typeof raw !== 'string' || !PLAYER_ID_RE.test(raw) || FORBIDDEN_IDS.has(raw)) {
    res.status(400).json({ error: 'Nieprawidłowy identyfikator gracza.' });
    return null;
  }
  return raw;
}

function sanitizeDisplayName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Muzyk Orkiestry';
  const cleaned = raw.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : 'Muzyk Orkiestry';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  // =========================================================================
  // WEB API ROUTES (/api/*)
  // =========================================================================

  // Health & API metadata
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'himen-suzafon-web-api',
      resolution: '3840x2160',
      pixelMultiplier: 16,
      timestamp: new Date().toISOString(),
    });
  });

  // Full game catalog (heroes, bosses, levels, cosmetics, upgrades)
  app.get('/api/catalog', (_req, res) => {
    res.json({
      heroes: HEROES,
      bosses: BOSSES,
      levels: LEVELS,
      hats: HAT_OPTIONS,
      outfits: OUTFIT_PALETTES,
      brassFinishes: BRASS_PALETTES,
      upgrades: UPGRADE_CATALOG,
    });
  });

  // Get or initialize player profile
  app.get('/api/profile/:playerId', (req, res) => {
    const playerId = validatePlayerId(req, res);
    if (!playerId) return;
    const record = getOrCreatePlayer(playerId);
    res.json(record);
  });

  // Update player hero selection & co-op mode
  app.put('/api/profile/:playerId/settings', (req, res) => {
    const playerId = validatePlayerId(req, res);
    if (!playerId) return;
    const record = getOrCreatePlayer(playerId);
    const body = req.body as Record<string, unknown>;

    if (body.selectedP1Hero !== undefined) {
      if (typeof body.selectedP1Hero !== 'string' || !VALID_HERO_IDS.has(body.selectedP1Hero)) {
        res.status(400).json({ error: 'Nieprawidłowy bohater P1.' });
        return;
      }
      record.save.selectedP1Hero = body.selectedP1Hero as HeroId;
    }

    if (body.selectedP2Hero !== undefined) {
      if (typeof body.selectedP2Hero !== 'string' || !VALID_HERO_IDS.has(body.selectedP2Hero)) {
        res.status(400).json({ error: 'Nieprawidłowy bohater P2.' });
        return;
      }
      record.save.selectedP2Hero = body.selectedP2Hero as HeroId;
    }

    if (body.coopEnabled !== undefined) {
      if (typeof body.coopEnabled !== 'boolean') {
        res.status(400).json({ error: 'Nieprawidłowy tryb co-op.' });
        return;
      }
      record.save.coopEnabled = body.coopEnabled;
    }

    record.updatedAt = new Date().toISOString();
    persistStore();
    res.json(record);
  });

  // Update P1 or P2 appearance (validates unlocked hats & palettes)
  app.put('/api/profile/:playerId/appearance', (req, res) => {
    const playerId = validatePlayerId(req, res);
    if (!playerId) return;
    const record = getOrCreatePlayer(playerId);
    const body = req.body as { slot?: unknown; appearance?: Partial<HeroAppearance> };

    const slot = body.slot;
    if (slot !== 1 && slot !== 2) {
      res.status(400).json({ error: 'Slot gracza musi wynosić 1 lub 2.' });
      return;
    }

    const appInput = body.appearance;
    if (!appInput || typeof appInput !== 'object') {
      res.status(400).json({ error: 'Brak danych wyglądu.' });
      return;
    }

    const target = slot === 1 ? record.save.p1Appearance : record.save.p2Appearance;

    if (appInput.hat !== undefined) {
      if (typeof appInput.hat !== 'string' || !VALID_HATS.has(appInput.hat)) {
        res.status(400).json({ error: 'Nieprawidłowe nakrycie głowy.' });
        return;
      }
      const hatCost = VALID_HATS.get(appInput.hat) ?? 0;
      if (hatCost > 0 && !record.unlockedHats.includes(appInput.hat as HatId)) {
        res.status(403).json({ error: 'To nakrycie głowy nie zostało jeszcze odblokowane.' });
        return;
      }
      target.hat = appInput.hat as HatId;
    }

    if (appInput.outfit !== undefined) {
      if (typeof appInput.outfit !== 'string' || !VALID_OUTFITS.has(appInput.outfit)) {
        res.status(400).json({ error: 'Nieprawidłowa paleta stroju.' });
        return;
      }
      target.outfit = appInput.outfit as OutfitId;
    }

    if (appInput.brassFinish !== undefined) {
      if (typeof appInput.brassFinish !== 'string' || !VALID_FINISHES.has(appInput.brassFinish)) {
        res.status(400).json({ error: 'Nieprawidłowe wykończenie instrumentu.' });
        return;
      }
      target.brassFinish = appInput.brassFinish as BrassFinishId;
    }

    record.updatedAt = new Date().toISOString();
    persistStore();
    res.json(record);
  });

  // Server-authoritative hat purchase
  app.post('/api/profile/:playerId/buy-hat', (req, res) => {
    const playerId = validatePlayerId(req, res);
    if (!playerId) return;
    const record = getOrCreatePlayer(playerId);
    const body = req.body as { hat?: unknown; equipSlot?: unknown };

    if (typeof body.hat !== 'string' || !VALID_HATS.has(body.hat)) {
      res.status(400).json({ error: 'Nieznane nakrycie głowy.' });
      return;
    }

    const hatId = body.hat as HatId;
    const cost = VALID_HATS.get(hatId) ?? 0;

    if (!record.unlockedHats.includes(hatId)) {
      if (record.save.decibels < cost) {
        res.status(400).json({ error: 'Za mało Decybeli (dB).' });
        return;
      }
      record.save.decibels -= cost;
      record.unlockedHats.push(hatId);
    }

    if (body.equipSlot === 1) {
      record.save.p1Appearance.hat = hatId;
    } else if (body.equipSlot === 2) {
      record.save.p2Appearance.hat = hatId;
    }

    record.updatedAt = new Date().toISOString();
    persistStore();
    res.json(record);
  });

  // Server-authoritative audio gear upgrade purchase
  app.post('/api/profile/:playerId/buy-upgrade', (req, res) => {
    const playerId = validatePlayerId(req, res);
    if (!playerId) return;
    const record = getOrCreatePlayer(playerId);
    const body = req.body as { key?: unknown };

    if (typeof body.key !== 'string' || !VALID_UPGRADES.has(body.key as keyof AudioUpgrades)) {
      res.status(400).json({ error: 'Nieznane ulepszenie sprzętu.' });
      return;
    }

    const key = body.key as keyof AudioUpgrades;
    const info = VALID_UPGRADES.get(key)!;
    const currentLevel = record.save.upgrades[key];
    if (currentLevel >= info.maxLevel) {
      res.status(400).json({ error: 'Osiągnięto maksymalny poziom ulepszenia.' });
      return;
    }

    const cost = info.baseCost + currentLevel * 55;
    if (record.save.decibels < cost) {
      res.status(400).json({ error: 'Za mało Decybeli (dB).' });
      return;
    }

    record.save.decibels -= cost;
    record.save.upgrades[key] = currentLevel + 1;
    record.updatedAt = new Date().toISOString();
    persistStore();
    res.json(record);
  });

  // Submit level completion or game over result & update leaderboard
  app.post('/api/profile/:playerId/run-result', (req, res) => {
    const playerId = validatePlayerId(req, res);
    if (!playerId) return;
    const record = getOrCreatePlayer(playerId);
    const body = req.body as Record<string, unknown>;

    const levelIndex = Number(body.levelIndex);
    if (!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= LEVELS.length) {
      res.status(400).json({ error: 'Nieprawidłowy numer etapu.' });
      return;
    }

    const victory = Boolean(body.victory);
    const score = Math.max(0, Math.min(250000, Math.floor(Number(body.score) || 0)));
    const rawDb = Math.max(0, Math.min(2500, Math.floor(Number(body.decibelsEarned) || 0)));
    const dbAwarded = victory ? rawDb : Math.floor(rawDb * 0.5);
    const perfectHits = Math.max(0, Math.min(5000, Math.floor(Number(body.perfectHits) || 0)));
    const maxCombo = Math.max(0, Math.min(500, Math.floor(Number(body.maxCombo) || 0)));
    const heroId =
      typeof body.heroId === 'string' && VALID_HERO_IDS.has(body.heroId)
        ? (body.heroId as HeroId)
        : record.save.selectedP1Hero;

    record.save.decibels += dbAwarded;
    record.save.highScore = Math.max(record.save.highScore, score);
    if (victory) {
      record.save.unlockedLevels = Math.min(
        LEVELS.length,
        Math.max(record.save.unlockedLevels, levelIndex + 2)
      );
    }
    record.updatedAt = new Date().toISOString();

    const levelDef = LEVELS[levelIndex];
    const bossId = heroId === 'himen' ? levelDef.himenRouteBoss : levelDef.rivalRouteBoss;
    const bossDef = BOSSES[bossId];

    if (score > 0) {
      const entry: LeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        playerId,
        playerName: sanitizeDisplayName(body.playerName ?? HEROES[heroId].name),
        heroId,
        levelIndex,
        levelName: levelDef.name,
        bossName: bossDef.name,
        score,
        perfectHits,
        maxCombo,
        coop: Boolean(body.coop ?? record.save.coopEnabled),
        victory,
        createdAt: new Date().toISOString(),
      };
      store.leaderboard.push(entry);
      store.leaderboard.sort((a, b) => b.score - a.score);
      store.leaderboard = store.leaderboard.slice(0, 25);
    }

    persistStore();
    res.json({
      profile: record,
      decibelsAwarded: dbAwarded,
      leaderboard: store.leaderboard.slice(0, 15),
    });
  });

  // Leaderboard endpoint
  app.get('/api/leaderboard', (_req, res) => {
    res.json({ entries: store.leaderboard.slice(0, 15) });
  });

  // 404 handler for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Nie znaleziono punktu końcowego Web API.' });
  });

  // =========================================================================
  // FRONTEND SERVING (Vite Middleware in Dev, Static dist/ in Production)
  // =========================================================================
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HIMEN Web API & Game Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server boot error:', err);
  process.exit(1);
});
