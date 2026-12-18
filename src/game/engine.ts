import { audioEngine, TrackId } from './audio';
import { LEVELS } from './levels';
import {
  drawBossPixelSprite,
  drawEnemyPixelSprite,
  drawHeroPixelSprite,
  drawPickupPixelSprite,
  drawSonicProjectile,
  drawSpeechBubble,
  ProjectileStyle,
} from './pixelSprites';
import {
  AudioUpgrades,
  BOSSES,
  BossDefinition,
  EnemyKind,
  HEROES,
  HeroAppearance,
  HeroDefinition,
  HeroId,
  HudSnapshot,
  LevelDef,
  PITCH_LABELS,
  PitchLevel,
  PlatformKind,
  RhythmGrade,
  RunSummary,
} from './types';

export const WORLD_W = 960;
export const WORLD_H = 540;
export const PIXEL_DENSITY = 4; // 4x width * 4x height = 3840x2160 (4x more pixels than 1920x1080!)
export const CANVAS_W = WORLD_W * PIXEL_DENSITY; // 3840
export const CANVAS_H = WORLD_H * PIXEL_DENSITY; // 2160
const GRAVITY = 1320;
const PITCH_ORDER: PitchLevel[] = ['low', 'mid', 'high'];

interface RuntimePlatform {
  id: string;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  w: number;
  h: number;
  kind: PlatformKind;
  moveAxis?: 'x' | 'y';
  moveRange: number;
  moveSpeed: number;
  solid: boolean;
  bounceSquash: number;
  crumbleState: 'idle' | 'shaking' | 'gone';
  crumbleTimer: number;
}

interface RuntimePlayer {
  slot: 1 | 2;
  hero: HeroDefinition;
  appearance: HeroAppearance;
  x: number;
  y: number; // bottom center
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  jumpsUsed: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  pitch: PitchLevel;
  fireTimer: number;
  blowingTimer: number;
  invulnTimer: number;
  superFlashTimer: number;
  dashTimer: number;
  walkPhase: number;
  combo: number;
  alive: boolean;
  respawnTimer: number;
  lastGrade: RhythmGrade | null;
  lastHarmony: boolean;
  speechText: string | null;
  speechTimer: number;
  lastBeatHit: number;
  patologTimer: number;
  smokeEmitTimer: number;
}

interface RuntimeEnemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number; // bottom center
  vx: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  patrolOrigin: number;
  walkPhase: number;
  shootTimer: number;
  jumpTimer: number;
  hurtTimer: number;
  defeated: boolean;
  spinAngle: number;
  spinTimer: number;
  weakPitch: PitchLevel | null;
}

interface RuntimeBoss {
  def: BossDefinition;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  phase: 1 | 2;
  animTime: number;
  attackTimer: number;
  attackCooldown: number;
  attackKind: number;
  hurtTimer: number;
  attackingVisual: number;
  superStage: 'none' | 'charge' | 'active';
  superTimer: number;
  speechText: string | null;
  speechTimer: number;
  defeated: boolean;
  defeatTimer: number;
}

interface RuntimeProjectile {
  fromPlayer: boolean;
  ownerSlot?: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  pierce: number;
  facing: 1 | -1;
  pitch: PitchLevel;
  style: ProjectileStyle;
  bounces?: boolean;
  homing?: boolean;
  waveAmp?: number;
  baseY?: number;
  hitIds: Set<number>;
}

interface RuntimePickup {
  x: number;
  y: number;
  kind: 'decibel' | 'health' | 'energy' | 'patolog';
  collected: boolean;
  bobOffset: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  noteGlyph?: string;
  isSmoke?: boolean;
}

export interface EngineConfig {
  levelIndex: number;
  p1Hero: HeroId;
  p2Hero: HeroId;
  coopEnabled: boolean;
  p1Appearance: HeroAppearance;
  p2Appearance: HeroAppearance;
  upgrades: AudioUpgrades;
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelComplete: (summary: RunSummary) => void;
  onGameOver: (summary: RunSummary) => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cfg: EngineConfig;
  private level: LevelDef;

  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private paused = false;
  private finished = false;

  private cameraX = 0;
  private arenaLocked = false;
  private bossWarningTimer = 0;
  private shakeTimer = 0;
  private shakeMag = 0;
  private hitstopTimer = 0;

  private platforms: RuntimePlatform[] = [];
  private players: RuntimePlayer[] = [];
  private enemies: RuntimeEnemy[] = [];
  private boss!: RuntimeBoss;
  private projectiles: RuntimeProjectile[] = [];
  private pickups: RuntimePickup[] = [];
  private floatingTexts: FloatingText[] = [];
  private particles: Particle[] = [];

  private keys = new Set<string>();
  private justPressed = new Set<string>();
  private virtualKeys = new Set<string>();
  private renderScale = PIXEL_DENSITY;
  private nextEnemyId = 1;

  private score = 0;
  private decibelsEarned = 0;
  private perfectHits = 0;
  private harmonyHits = 0;
  private maxCombo = 0;
  private hudEmitTimer = 0;

  constructor(canvas: HTMLCanvasElement, cfg: EngineConfig) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.renderScale = Math.max(1, canvas.width / WORLD_W);
    this.cfg = cfg;
    this.level = LEVELS[Math.min(LEVELS.length - 1, Math.max(0, cfg.levelIndex))];

    this.initLevel();
    this.bindEvents();
  }

  private initLevel(): void {
    const lv = this.level;
    this.platforms = lv.platforms.map((p) => ({
      id: p.id,
      baseX: p.x,
      baseY: p.y,
      x: p.x,
      y: p.y,
      prevX: p.x,
      prevY: p.y,
      w: p.w,
      h: p.h,
      kind: p.kind,
      moveAxis: p.moveAxis,
      moveRange: p.moveRange ?? 0,
      moveSpeed: p.moveSpeed ?? 2,
      solid: true,
      bounceSquash: 0,
      crumbleState: 'idle',
      crumbleTimer: 0,
    }));

    const bonusHp = this.cfg.upgrades.reinforcedCone * 20;
    const createPlayer = (slot: 1 | 2, heroId: HeroId, app: HeroAppearance, spawnX: number): RuntimePlayer => {
      const def = HEROES[heroId];
      return {
        slot,
        hero: def,
        appearance: app,
        x: spawnX,
        y: 440,
        vx: 0,
        vy: 0,
        w: 34,
        h: 54,
        facing: 1,
        grounded: false,
        jumpsUsed: 0,
        hp: def.baseHp + bonusHp,
        maxHp: def.baseHp + bonusHp,
        energy: 35, // Start with a little energy for momentum!
        maxEnergy: 100,
        pitch: def.defaultPitch,
        fireTimer: 0,
        blowingTimer: 0,
        invulnTimer: 0,
        superFlashTimer: 0,
        dashTimer: 0,
        walkPhase: 0,
        combo: 0,
        alive: true,
        respawnTimer: 0,
        lastGrade: null,
        lastHarmony: false,
        speechText: slot === 1 ? def.battleCries[0] : 'DOŁĄCZAM DO ORKIESTRY!',
        speechTimer: 2.4,
        lastBeatHit: -1,
        patologTimer: 0,
        smokeEmitTimer: 0,
      };
    };

    this.players = [createPlayer(1, this.cfg.p1Hero, this.cfg.p1Appearance, 110)];
    if (this.cfg.coopEnabled) {
      this.players.push(createPlayer(2, this.cfg.p2Hero, this.cfg.p2Appearance, 62));
    }

    this.enemies = lv.enemies.map((sp) => this.makeEnemy(sp.kind, sp.x, sp.y));

    // Crucial story twist:
    // If P1 chose HIMEN => fight rival wind-instrument bosses!
    // If P1 chose ANY OTHER musician => fight HIMEN with sousaphone in a different comical persona each level!
    const bossId = this.cfg.p1Hero === 'himen' ? lv.himenRouteBoss : lv.rivalRouteBoss;
    const bossDef = BOSSES[bossId];
    const coopHpScale = this.cfg.coopEnabled ? 1.38 : 1;

    this.boss = {
      def: bossDef,
      active: false,
      x: lv.bossSpawnX,
      y: lv.bossSpawnY,
      vx: 0,
      vy: 0,
      w: 66,
      h: 96,
      hp: Math.round(bossDef.maxHp * coopHpScale),
      maxHp: Math.round(bossDef.maxHp * coopHpScale),
      facing: -1,
      phase: 1,
      animTime: 0,
      attackTimer: 1.5,
      attackCooldown: 2.1,
      attackKind: 0,
      hurtTimer: 0,
      attackingVisual: 0,
      superStage: 'none',
      superTimer: 0,
      speechText: null,
      speechTimer: 0,
      defeated: false,
      defeatTimer: 0,
    };

    this.pickups = lv.pickups.map((pk, idx) => ({
      x: pk.x,
      y: pk.y,
      kind: pk.kind,
      collected: false,
      bobOffset: idx * 1.1,
    }));

    this.projectiles = [];
    this.floatingTexts = [];
    this.particles = [];
    this.cameraX = 0;
    this.arenaLocked = false;
    this.bossWarningTimer = 0;
  }

  private makeEnemy(kind: EnemyKind, x: number, y: number): RuntimeEnemy {
    const stats: Record<
      EnemyKind,
      { hp: number; w: number; h: number; weak: PitchLevel | null }
    > = {
      clarinet_runner: { hp: 42, w: 32, h: 46, weak: 'mid' },
      flute_jumper: { hp: 36, w: 30, h: 44, weak: 'high' },
      tuba_tank: { hp: 85, w: 46, h: 60, weak: 'low' },
      oboe_sniper: { hp: 44, w: 32, h: 48, weak: 'mid' },
      trumpet_balloon: { hp: 38, w: 36, h: 62, weak: 'high' },
    };
    const st = stats[kind];
    return {
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: kind === 'clarinet_runner' ? -95 : -55,
      vy: 0,
      w: st.w,
      h: st.h,
      hp: st.hp,
      maxHp: st.hp,
      facing: -1,
      patrolOrigin: x,
      walkPhase: Math.random() * 6,
      shootTimer: 1.2 + Math.random() * 1.4,
      jumpTimer: 1.1 + Math.random() * 1.2,
      hurtTimer: 0,
      defeated: false,
      spinAngle: 0,
      spinTimer: 0,
      weakPitch: st.weak,
    };
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      [
        'Space',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
      ].includes(code)
    ) {
      e.preventDefault();
    }
    if (code === 'Escape') {
      this.togglePause();
      return;
    }
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
  }

  public start(): void {
    audioEngine.startTrack(this.level.theme);
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (!this.paused && !this.finished) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
    this.emitHud();
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    audioEngine.setTempoMultiplier(1.0);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  public togglePause(): void {
    if (this.finished) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.clearVirtualKeys();
    }
    this.emitHud();
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public setResolutionScale(scale: number): void {
    const clamped = Math.max(1, Math.min(PIXEL_DENSITY, scale));
    if (Math.abs(clamped - this.renderScale) < 0.01 && this.canvas.width === Math.round(WORLD_W * clamped)) {
      return;
    }
    this.renderScale = clamped;
    this.canvas.width = Math.round(WORLD_W * clamped);
    this.canvas.height = Math.round(WORLD_H * clamped);
    this.ctx.imageSmoothingEnabled = false;
  }

  public setVirtualKey(code: string, pressed: boolean): void {
    if (pressed) {
      audioEngine.unlock();
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
      this.virtualKeys.add(code);
    } else {
      this.keys.delete(code);
      this.virtualKeys.delete(code);
    }
  }

  public clearVirtualKeys(): void {
    for (const code of this.virtualKeys) {
      this.keys.delete(code);
    }
    this.virtualKeys.clear();
  }

  private addShake(mag: number, dur: number): void {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTimer = Math.max(this.shakeTimer, dur);
  }

  private addFloating(x: number, y: number, text: string, color: string, size = 14): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -54,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private spawnNotesBurst(x: number, y: number, count: number, color: string): void {
    const glyphs = ['♪', '♫', '★', '!'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 75 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 6 + Math.random() * 4,
        color,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        noteGlyph: Math.random() > 0.35 ? glyphs[i % glyphs.length] : undefined,
      });
    }
  }

  private update(dt: number): void {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.justPressed.clear();
      return;
    }

    this.elapsed += dt;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.bossWarningTimer > 0) {
      this.bossWarningTimer = Math.max(0, this.bossWarningTimer - dt);
    }

    const beat = audioEngine.getBeatState();

    this.updatePlatforms(dt, beat.beatIndex);
    this.updatePlayers(dt, beat);
    this.updateCamera(dt);
    this.updateEnemies(dt, beat.beatIndex);
    this.updateBoss(dt, beat.beatIndex);
    this.updateProjectiles(dt);
    this.updatePickups();
    this.updateHazards();
    this.updateParticlesAndText(dt);

    // Check Boss Arena trigger
    if (!this.arenaLocked) {
      const furthestX = Math.max(...this.players.filter((p) => p.alive).map((p) => p.x), 0);
      if (furthestX >= this.level.arenaStartX) {
        this.arenaLocked = true;
        this.boss.active = true;
        this.bossWarningTimer = 2.4;
        this.boss.speechText = this.boss.def.introCry;
        this.boss.speechTimer = 3.4;
        const bossTrack: TrackId =
          this.boss.def.id === 'wojki'
            ? 'boss_folk'
            : this.boss.def.id === 'kapelmajster_jan'
            ? 'boss_sacral'
            : this.boss.def.id === 'pani_dyrektor'
            ? 'boss_disco'
            : 'boss';
        audioEngine.startTrack(bossTrack);
        this.addShake(6, 0.35);
      }
    }

    // Check game over
    const anyAlive = this.players.some((p) => p.alive);
    if (!anyAlive) {
      this.finished = true;
      audioEngine.playComicalBonk();
      this.cfg.onGameOver({
        levelIndex: this.level.index,
        levelName: this.level.name,
        bossName: this.boss.def.name,
        bossDefeatQuote: 'Orkiestra dęta tym razem zagłuszyła bohaterów! Spróbuj ponownie!',
        score: this.score,
        decibelsEarned: this.decibelsEarned,
        perfectHits: this.perfectHits,
        harmonyHits: this.harmonyHits,
        maxCombo: this.maxCombo,
        victory: false,
        isFinalLevel: this.level.index === LEVELS.length - 1,
      });
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.justPressed.clear();
  }

  private updatePlatforms(dt: number, beatIndex: number): void {
    const beatBarParity = Math.floor(beatIndex / 2) % 2;
    for (const p of this.platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      if (p.bounceSquash > 0) p.bounceSquash = Math.max(0, p.bounceSquash - dt * 5);

      if (p.kind === 'moving') {
        const offset = Math.sin(this.elapsed * p.moveSpeed) * p.moveRange;
        if (p.moveAxis === 'x') p.x = p.baseX + offset;
        else p.y = p.baseY + offset;
        p.solid = true;
      } else if (p.kind === 'beat_even') {
        p.solid = beatBarParity === 0;
      } else if (p.kind === 'beat_odd') {
        p.solid = beatBarParity === 1;
      } else if (p.kind === 'crumble') {
        if (p.crumbleState === 'shaking') {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'gone';
            p.solid = false;
            p.crumbleTimer = 3.2;
          }
        } else if (p.crumbleState === 'gone') {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'idle';
            p.solid = true;
          }
        }
      }
    }
  }

  private getPlayerControls(slot: 1 | 2) {
    const solo = !this.cfg.coopEnabled;
    if (slot === 1) {
      return {
        left: this.keys.has('KeyA') || (solo && this.keys.has('ArrowLeft')),
        right: this.keys.has('KeyD') || (solo && this.keys.has('ArrowRight')),
        jumpPressed: this.justPressed.has('KeyW') || (solo && this.justPressed.has('ArrowUp')),
        jumpHeld: this.keys.has('KeyW') || (solo && this.keys.has('ArrowUp')),
        firePressed:
          this.justPressed.has('KeyF') ||
          this.justPressed.has('Space') ||
          (solo && this.justPressed.has('KeyJ')),
        superPressed:
          this.justPressed.has('KeyG') ||
          this.justPressed.has('ShiftLeft') ||
          (solo && this.justPressed.has('ShiftRight')) ||
          this.justPressed.has('KeyX'),
        pitchDown: this.justPressed.has('KeyQ'),
        pitchUp: this.justPressed.has('KeyE'),
        pitchAuto: this.justPressed.has('KeyR'),
      };
    }
    return {
      left: this.keys.has('ArrowLeft'),
      right: this.keys.has('ArrowRight'),
      jumpPressed: this.justPressed.has('ArrowUp'),
      jumpHeld: this.keys.has('ArrowUp'),
      firePressed:
        this.justPressed.has('KeyK') ||
        this.justPressed.has('Slash') ||
        this.justPressed.has('Numpad1') ||
        this.justPressed.has('Enter'),
      superPressed:
        this.justPressed.has('KeyL') ||
        this.justPressed.has('Period') ||
        this.justPressed.has('Numpad2'),
      pitchDown: this.justPressed.has('KeyI'),
      pitchUp: this.justPressed.has('KeyO'),
      pitchAuto: this.justPressed.has('KeyP'),
    };
  }

  private updatePlayers(dt: number, beat: ReturnType<typeof audioEngine.getBeatState>): void {
    const minX = this.arenaLocked ? this.level.arenaStartX - 60 : Math.max(20, this.cameraX + 16);
    const maxX = this.level.width - 28;

    for (const p of this.players) {
      if (p.speechTimer > 0) p.speechTimer -= dt;
      if (p.speechTimer <= 0) p.speechText = null;

      if (!p.alive) {
        // Co-op Encore revival!
        if (this.cfg.coopEnabled) {
          const mate = this.players.find((o) => o.slot !== p.slot && o.alive);
          if (mate) {
            p.respawnTimer -= dt;
            if (p.respawnTimer <= 0) {
              p.alive = true;
              p.hp = Math.round(p.maxHp * 0.45);
              p.x = mate.x;
              p.y = mate.y - 80;
              p.vx = 0;
              p.vy = -120;
              p.invulnTimer = 2.0;
              p.speechText = 'BIS!! WRACAM NA SCENĘ!';
              p.speechTimer = 2.0;
              audioEngine.playPickup();
              this.spawnNotesBurst(p.x, p.y - 25, 10, '#38bdf8');
            }
          }
        }
        continue;
      }

      if (p.fireTimer > 0) p.fireTimer -= dt;
      if (p.blowingTimer > 0) p.blowingTimer = Math.max(0, p.blowingTimer - dt * 3.8);
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.superFlashTimer > 0) p.superFlashTimer -= dt;

      // PATOLOG 5-second buff: continuous smoke billowing from sousaphone bell + rapid energy boost!
      if (p.patologTimer > 0) {
        p.patologTimer = Math.max(0, p.patologTimer - dt);
        p.energy = Math.min(p.maxEnergy, p.energy + dt * 22);
        p.smokeEmitTimer -= dt;
        if (p.smokeEmitTimer <= 0) {
          p.smokeEmitTimer = 0.055;
          const bellX = p.hero.id === 'himen' ? p.x + p.facing * 17 : p.x + p.facing * 26;
          const bellY = p.hero.id === 'himen' ? p.y - 72 : p.y - 44;
          const smokeColors = ['#e2e8f0', '#cbd5e1', '#94a3b8', '#f8fafc'];
          this.particles.push({
            x: bellX + (Math.random() - 0.5) * 8,
            y: bellY + (Math.random() - 0.5) * 6,
            vx: p.facing * (24 + Math.random() * 44) + (Math.random() - 0.5) * 16,
            vy: -46 - Math.random() * 48,
            size: 5 + Math.random() * 5,
            color: smokeColors[Math.floor(Math.random() * smokeColors.length)],
            life: 0.75 + Math.random() * 0.45,
            maxLife: 1.2,
            isSmoke: true,
          });
        }
      }

      // Passive gentle energy trickle
      p.energy = Math.min(p.maxEnergy, p.energy + dt * 2.2);

      const ctrl = this.getPlayerControls(p.slot);

      // Pitch shifting
      if (ctrl.pitchDown) {
        const idx = PITCH_ORDER.indexOf(p.pitch);
        p.pitch = PITCH_ORDER[(idx + 2) % 3];
        this.addFloating(p.x, p.y - 64, PITCH_LABELS[p.pitch].short, PITCH_LABELS[p.pitch].color, 12);
      } else if (ctrl.pitchUp) {
        const idx = PITCH_ORDER.indexOf(p.pitch);
        p.pitch = PITCH_ORDER[(idx + 1) % 3];
        this.addFloating(p.x, p.y - 64, PITCH_LABELS[p.pitch].short, PITCH_LABELS[p.pitch].color, 12);
      } else if (ctrl.pitchAuto) {
        p.pitch = beat.targetPitch;
        this.addFloating(p.x, p.y - 64, `STROJENIE: ${PITCH_LABELS[p.pitch].short}`, PITCH_LABELS[p.pitch].color, 12);
      }

      // Movement
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        p.vx = p.facing * 560;
        p.vy = 0;
      } else {
        const moveDir = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
        if (moveDir !== 0) {
          p.facing = moveDir > 0 ? 1 : -1;
          p.vx = moveDir * p.hero.moveSpeed;
          p.walkPhase += dt * 11;
        } else {
          p.vx *= Math.pow(0.0005, dt);
          if (Math.abs(p.vx) < 8) p.vx = 0;
        }

        // Jump & Double Jump
        if (ctrl.jumpPressed) {
          const maxJumps = p.hero.doubleJump ? 2 : 1;
          if (p.grounded || p.jumpsUsed < maxJumps) {
            p.vy = -p.hero.jumpForce * (p.jumpsUsed === 1 ? 0.92 : 1);
            p.grounded = false;
            p.jumpsUsed++;
            audioEngine.playJump(false);
            this.spawnNotesBurst(p.x, p.y, 4, '#fef08a');
          }
        }

        // Gravity & Klara's piccolo glide!
        let grav = GRAVITY;
        if (p.hero.glide && !p.grounded && p.vy > 0 && ctrl.jumpHeld) {
          grav = GRAVITY * 0.28;
          p.vy = Math.min(p.vy, 130);
        }
        p.vy = Math.min(780, p.vy + grav * dt);
      }

      // Primary Sonic Attack
      if (ctrl.firePressed && p.fireTimer <= 0) {
        this.firePrimaryAttack(p, beat);
      }

      // SUPER ATTACK (100% Energy -> consumes ALL energy!)
      if (ctrl.superPressed) {
        if (p.energy >= 99.5) {
          this.fireSuperAttack(p);
        } else {
          this.addFloating(p.x, p.y - 66, `ENERGIA ${Math.floor(p.energy)}%!`, '#94a3b8', 11);
        }
      }

      // Integrate X & Y with platform collisions
      const prevY = p.y;
      p.x += p.vx * dt;
      p.x = Math.max(minX, Math.min(maxX, p.x));
      p.y += p.vy * dt;

      p.grounded = false;
      for (const plat of this.platforms) {
        if (!plat.solid) continue;
        const overlapX = p.x + p.w * 0.42 > plat.x && p.x - p.w * 0.42 < plat.x + plat.w;
        if (overlapX && p.vy >= 0 && prevY <= plat.prevY + 12 && p.y >= plat.y) {
          if (plat.kind === 'bounce') {
            p.y = plat.y;
            p.vy = -760;
            p.grounded = false;
            p.jumpsUsed = 1;
            plat.bounceSquash = 1;
            audioEngine.playJump(true);
            this.spawnNotesBurst(p.x, plat.y, 6, '#f59e0b');
            this.addFloating(p.x, plat.y - 26, 'BUM-BOING!', '#fde047', 13);
          } else {
            p.y = plat.y;
            p.vy = 0;
            p.grounded = true;
            p.jumpsUsed = 0;
            // Ride moving platform
            if (plat.kind === 'moving') {
              p.x += plat.x - plat.prevX;
              p.y += plat.y - plat.prevY;
            }
            if (plat.kind === 'crumble' && plat.crumbleState === 'idle') {
              plat.crumbleState = 'shaking';
              plat.crumbleTimer = 0.65;
            }
          }
        }
      }

      // Fell into pit!
      if (p.y > WORLD_H + 90) {
        this.damagePlayer(p, 22, true);
        if (p.alive) {
          // Rescue back to safe ground or teammate!
          const mate = this.players.find((o) => o.slot !== p.slot && o.alive);
          if (mate) {
            p.x = mate.x;
            p.y = mate.y - 90;
          } else {
            const safePlat = this.platforms
              .filter((pl) => pl.solid && pl.kind === 'solid' && pl.x <= p.x + 140)
              .sort((a, b) => Math.abs(a.x + a.w / 2 - p.x) - Math.abs(b.x + b.w / 2 - p.x))[0];
            p.x = safePlat ? safePlat.x + safePlat.w * 0.5 : Math.max(80, this.cameraX + 120);
            p.y = safePlat ? safePlat.y - 50 : 280;
          }
          p.vy = -140;
          p.speechText = 'UPS! POŚLIZG NA NUCIE!';
          p.speechTimer = 1.6;
        }
      }
    }

    // Speed up musical rhythm while any player has the 5-second Patolog buff!
    const anyPatolog = this.players.some((pl) => pl.alive && pl.patologTimer > 0);
    audioEngine.setTempoMultiplier(anyPatolog ? 1.38 : 1.0);
  }

  private firePrimaryAttack(
    p: RuntimePlayer,
    beat: ReturnType<typeof audioEngine.getBeatState>
  ): void {
    const evalRes = audioEngine.evaluateRhythm(p.pitch, this.cfg.upgrades.pitchMaster);
    p.fireTimer = p.hero.fireCooldown;
    p.blowingTimer = 1;
    p.lastGrade = evalRes.grade;
    p.lastHarmony = evalRes.harmony;

    // Co-op DUET check! If teammate also hit PERFECT on same beat
    let duetBonus = 1;
    if (evalRes.grade === 'PERFECT') {
      p.lastBeatHit = beat.beatIndex;
      p.combo++;
      this.perfectHits++;
      this.maxCombo = Math.max(this.maxCombo, p.combo);
      const mate = this.players.find((o) => o.slot !== p.slot && o.alive);
      if (mate && mate.lastBeatHit === beat.beatIndex) {
        duetBonus = 1.35;
        this.addFloating((p.x + mate.x) / 2, Math.min(p.y, mate.y) - 82, 'DUET! x1.35', '#f472b6', 16);
      }
    } else if (evalRes.grade === 'GOOD') {
      p.combo++;
      this.maxCombo = Math.max(this.maxCombo, p.combo);
    } else {
      p.combo = 0;
    }

    if (evalRes.harmony) {
      this.harmonyHits++;
    }

    // Energy gain scaled by Złoty Tłumik upgrade
    const energyMult = 1 + this.cfg.upgrades.goldMute * 0.2;
    p.energy = Math.min(p.maxEnergy, p.energy + evalRes.energyBonus * energyMult);

    // Damage scaled by Wzmacniacz Lampowy upgrade + Rhythm + Pitch Harmony
    const ampMult = 1 + this.cfg.upgrades.tubeAmp * 0.15;
    const damage = Math.round(p.hero.baseDamage * ampMult * evalRes.damageMult * duetBonus);

    const spawnX = p.x + p.facing * 26;
    const spawnY = p.y - 34;

    if (p.hero.projectileStyle === 'bass_cone') {
      // Wide sonic cone wave that pushes through crowds!
      this.projectiles.push({
        fromPlayer: true,
        ownerSlot: p.slot,
        x: spawnX,
        y: spawnY,
        vx: p.facing * p.hero.projectileSpeed,
        vy: 0,
        radius: evalRes.grade === 'PERFECT' ? 34 : 26,
        damage,
        life: 0.65,
        maxLife: 0.65,
        pierce: evalRes.grade === 'PERFECT' ? 5 : 3,
        facing: p.facing,
        pitch: p.pitch,
        style: 'bass_cone',
        hitIds: new Set(),
      });
    } else if (p.hero.projectileStyle === 'trumpet_burst') {
      // Rapid 2-note burst on PERFECT, 1 fast note otherwise
      const count = evalRes.grade === 'PERFECT' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          fromPlayer: true,
          ownerSlot: p.slot,
          x: spawnX + p.facing * i * 16,
          y: spawnY + (i === 1 ? -10 : 0),
          vx: p.facing * p.hero.projectileSpeed,
          vy: i === 1 ? -28 : 0,
          radius: 13,
          damage: count === 2 ? Math.round(damage * 0.72) : damage,
          life: 0.9,
          maxLife: 0.9,
          pierce: 1,
          facing: p.facing,
          pitch: p.pitch,
          style: 'trumpet_burst',
          hitIds: new Set(),
        });
      }
    } else if (p.hero.projectileStyle === 'trombone_slide') {
      this.projectiles.push({
        fromPlayer: true,
        ownerSlot: p.slot,
        x: spawnX + p.facing * 10,
        y: spawnY,
        vx: p.facing * p.hero.projectileSpeed,
        vy: 0,
        radius: 22,
        damage,
        life: 0.78,
        maxLife: 0.78,
        pierce: 4,
        facing: p.facing,
        pitch: p.pitch,
        style: 'trombone_slide',
        hitIds: new Set(),
      });
    } else {
      // Piccolo spiral homing high-tone notes!
      this.projectiles.push({
        fromPlayer: true,
        ownerSlot: p.slot,
        x: spawnX,
        y: spawnY,
        vx: p.facing * p.hero.projectileSpeed,
        vy: -25,
        radius: 14,
        damage,
        life: 1.05,
        maxLife: 1.05,
        pierce: evalRes.grade === 'PERFECT' ? 2 : 1,
        facing: p.facing,
        pitch: p.pitch,
        style: 'piccolo_spiral',
        homing: true,
        hitIds: new Set(),
      });
    }

    audioEngine.playInstrumentBlast(p.hero.projectileStyle, p.pitch, evalRes.grade);

    // Floating Rhythm + Pitch judgment!
    const gradeLabel =
      evalRes.grade === 'PERFECT'
        ? evalRes.harmony
          ? 'IDEALNIE! +HARMONIA!'
          : 'IDEALNIE!'
        : evalRes.grade === 'GOOD'
        ? evalRes.harmony
          ? 'DOBRZE +TON!'
          : 'DOBRZE!'
        : 'FAŁSZ!';
    const gradeColor =
      evalRes.grade === 'PERFECT'
        ? '#fde047'
        : evalRes.grade === 'GOOD'
        ? '#38bdf8'
        : '#f87171';
    this.addFloating(p.x, p.y - 68, gradeLabel, gradeColor, evalRes.grade === 'PERFECT' ? 15 : 12);

    if (evalRes.grade === 'PERFECT' && Math.random() < 0.25 && !p.speechText) {
      p.speechText = p.hero.battleCries[Math.floor(Math.random() * p.hero.battleCries.length)];
      p.speechTimer = 1.3;
    }
  }

  private fireSuperAttack(p: RuntimePlayer): void {
    // Consumes ALL 100% Energy!
    p.energy = 0;
    p.superFlashTimer = 0.9;
    p.blowingTimer = 1.4;
    p.invulnTimer = Math.max(p.invulnTimer, 0.85);
    p.speechText = p.hero.superCry;
    p.speechTimer = 2.1;

    const subMult = 1 + this.cfg.upgrades.subwoofer * 0.22;
    const superDamage = Math.round(115 * subMult);

    if (p.hero.id === 'himen') {
      // FARFOLENIE — out-of-tune low brass backing + colossal seismic wave!
      audioEngine.playFarfolenie();
      this.addFloating(p.x, p.y - 84, 'FARFOLENIE!! (NIE STROI!)', '#facc15', 16);
    } else {
      audioEngine.playBassDrop();
    }
    this.addShake(14, 0.55);
    this.hitstopTimer = 0.06;
    this.spawnNotesBurst(p.x, p.y - 34, 24, '#fde047');

    // Clear enemy projectiles on screen!
    this.projectiles = this.projectiles.filter((pr) => pr.fromPlayer);

    if (p.hero.id === 'himen') {
      // FARFOLENIE — colossal seismic wave destroying everything in its path!
      this.projectiles.push({
        fromPlayer: true,
        ownerSlot: p.slot,
        x: p.x + p.facing * 32,
        y: p.y - 44,
        vx: p.facing * 520,
        vy: 0,
        radius: Math.round(92 * (1 + this.cfg.upgrades.subwoofer * 0.08)),
        damage: Math.round(superDamage * 1.25),
        life: 1.5,
        maxLife: 1.5,
        pierce: 99,
        facing: p.facing,
        pitch: p.pitch,
        style: 'super_wave',
        hitIds: new Set(),
      });
    } else if (p.hero.id === 'rysiek') {
      // FANFARA ODRZUTOWA — high-speed jet dash + fanfare shower!
      p.dashTimer = 0.36;
      for (let i = -2; i <= 2; i++) {
        this.projectiles.push({
          fromPlayer: true,
          ownerSlot: p.slot,
          x: p.x + p.facing * 20,
          y: p.y - 36 + i * 16,
          vx: p.facing * 640,
          vy: i * 55,
          radius: 26,
          damage: Math.round(superDamage * 0.6),
          life: 1.15,
          maxLife: 1.15,
          pierce: 8,
          facing: p.facing,
          pitch: p.pitch,
          style: 'super_wave',
          hitIds: new Set(),
        });
      }
    } else if (p.hero.id === 'zbyszek') {
      // MEGA-GLISSANDO — twin piercing slide waves forward & backward!
      for (const dir of [p.facing, -p.facing as 1 | -1]) {
        this.projectiles.push({
          fromPlayer: true,
          ownerSlot: p.slot,
          x: p.x + dir * 24,
          y: p.y - 38,
          vx: dir * 680,
          vy: 0,
          radius: 64,
          damage: Math.round(superDamage * 1.05),
          life: 1.2,
          maxLife: 1.2,
          pierce: 99,
          facing: dir,
          pitch: p.pitch,
          style: 'super_wave',
          hitIds: new Set(),
        });
      }
    } else {
      // SZKŁOTŁUK SOPRANOWY — 8-way homing ultrasonic cyclone!
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        this.projectiles.push({
          fromPlayer: true,
          ownerSlot: p.slot,
          x: p.x,
          y: p.y - 34,
          vx: Math.cos(ang) * 440,
          vy: Math.sin(ang) * 440,
          radius: 24,
          damage: Math.round(superDamage * 0.55),
          life: 1.35,
          maxLife: 1.35,
          pierce: 4,
          facing: p.facing,
          pitch: 'high',
          style: 'piccolo_spiral',
          homing: true,
          hitIds: new Set(),
        });
      }
    }
  }

  private damagePlayer(p: RuntimePlayer, amount: number, ignoreInvuln = false): void {
    if (!p.alive) return;
    if (!ignoreInvuln && p.invulnTimer > 0) return;
    p.hp = Math.max(0, p.hp - amount);
    p.invulnTimer = 1.1;
    p.combo = 0;
    audioEngine.playComicalBonk();
    this.addShake(5, 0.2);
    this.addFloating(p.x, p.y - 60, `-${amount} AUĆ!`, '#fb7185', 14);

    if (p.hp <= 0) {
      p.alive = false;
      p.respawnTimer = 6.0;
      this.spawnNotesBurst(p.x, p.y - 24, 14, '#fb7185');
    }
  }

  private updateCamera(dt: number): void {
    if (this.arenaLocked) {
      const targetX = Math.min(this.level.width - WORLD_W, this.level.arenaStartX - 70);
      this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 4);
      return;
    }
    const living = this.players.filter((p) => p.alive);
    if (living.length === 0) return;
    const avgX = living.reduce((acc, p) => acc + p.x, 0) / living.length;
    const targetX = Math.max(0, Math.min(this.level.width - WORLD_W, avgX - WORLD_W * 0.36));
    this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 5.5);
  }

  private updateEnemies(dt: number, _beatIndex: number): void {
    const livingPlayers = this.players.filter((p) => p.alive);

    for (const e of this.enemies) {
      if (e.defeated) {
        e.spinTimer -= dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy += 900 * dt;
        e.spinAngle += dt * 16;
        continue;
      }

      if (e.hurtTimer > 0) e.hurtTimer -= dt;
      // Only active near camera
      if (Math.abs(e.x - (this.cameraX + WORLD_W / 2)) > WORLD_W * 0.85) continue;

      const nearest = livingPlayers.sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
      e.walkPhase += dt * 7;

      if (e.kind === 'trumpet_balloon') {
        e.x += Math.sin(this.elapsed * 1.8 + e.id) * 65 * dt;
        e.y += Math.cos(this.elapsed * 2.4 + e.id) * 28 * dt;
        if (nearest) e.facing = nearest.x < e.x ? -1 : 1;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && nearest) {
          e.shootTimer = 2.3;
          const dx = nearest.x - e.x;
          const dy = nearest.y - 30 - (e.y - 26);
          const len = Math.max(1, Math.hypot(dx, dy));
          this.projectiles.push({
            fromPlayer: false,
            x: e.x + e.facing * 18,
            y: e.y - 26,
            vx: (dx / len) * 230,
            vy: (dy / len) * 230,
            radius: 10,
            damage: 14,
            life: 2.4,
            maxLife: 2.4,
            pierce: 1,
            facing: e.facing,
            pitch: 'high',
            style: 'enemy_note',
            hitIds: new Set(),
          });
        }
      } else {
        // Grounded / jumping wind-army enemies
        if (e.kind === 'clarinet_runner') {
          if (nearest && Math.abs(nearest.x - e.x) < 340) {
            e.facing = nearest.x < e.x ? -1 : 1;
            e.vx = e.facing * 128;
          } else {
            if (Math.abs(e.x - e.patrolOrigin) > 110) e.vx = -e.vx;
            e.facing = e.vx >= 0 ? 1 : -1;
          }
        } else if (e.kind === 'flute_jumper') {
          if (nearest) e.facing = nearest.x < e.x ? -1 : 1;
          e.vx = e.facing * 75;
          e.jumpTimer -= dt;
          if (e.jumpTimer <= 0 && e.vy === 0) {
            e.vy = -450;
            e.jumpTimer = 1.6;
          }
          e.shootTimer -= dt;
          if (e.shootTimer <= 0 && nearest && Math.abs(nearest.x - e.x) < 420) {
            e.shootTimer = 2.4;
            this.projectiles.push({
              fromPlayer: false,
              x: e.x + e.facing * 16,
              y: e.y - 26,
              vx: e.facing * 260,
              vy: -30,
              radius: 9,
              damage: 12,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              facing: e.facing,
              pitch: 'high',
              style: 'enemy_note',
              hitIds: new Set(),
            });
          }
        } else if (e.kind === 'tuba_tank') {
          if (Math.abs(e.x - e.patrolOrigin) > 90) e.vx = -e.vx;
          e.facing = e.vx >= 0 ? 1 : -1;
          e.shootTimer -= dt;
          if (e.shootTimer <= 0 && nearest && Math.abs(nearest.x - e.x) < 440) {
            e.shootTimer = 2.6;
            e.facing = nearest.x < e.x ? -1 : 1;
            this.projectiles.push({
              fromPlayer: false,
              x: e.x + e.facing * 24,
              y: e.y - 34,
              vx: e.facing * 220,
              vy: 0,
              radius: 14,
              damage: 18,
              life: 2.2,
              maxLife: 2.2,
              pierce: 1,
              facing: e.facing,
              pitch: 'low',
              style: 'boss_orb',
              hitIds: new Set(),
            });
          }
        } else if (e.kind === 'oboe_sniper') {
          e.vx = 0;
          if (nearest) e.facing = nearest.x < e.x ? -1 : 1;
          e.shootTimer -= dt;
          if (e.shootTimer <= 0 && nearest && Math.abs(nearest.x - e.x) < 520) {
            e.shootTimer = 2.0;
            this.projectiles.push({
              fromPlayer: false,
              x: e.x + e.facing * 26,
              y: e.y - 30,
              vx: e.facing * 360,
              vy: 0,
              radius: 9,
              damage: 14,
              life: 2.2,
              maxLife: 2.2,
              pierce: 1,
              facing: e.facing,
              pitch: 'mid',
              style: 'enemy_note',
              hitIds: new Set(),
            });
          }
        }

        const prevY = e.y;
        e.vy = Math.min(720, e.vy + GRAVITY * dt);
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        for (const plat of this.platforms) {
          if (!plat.solid) continue;
          if (
            e.x + e.w * 0.4 > plat.x &&
            e.x - e.w * 0.4 < plat.x + plat.w &&
            e.vy >= 0 &&
            prevY <= plat.y + 12 &&
            e.y >= plat.y
          ) {
            e.y = plat.y;
            e.vy = 0;
          }
        }

        if (e.y > WORLD_H + 120) {
          e.defeated = true;
          e.spinTimer = 0;
        }
      }

      // Contact damage with players
      for (const p of livingPlayers) {
        if (
          Math.abs(p.x - e.x) < (p.w + e.w) * 0.42 &&
          Math.abs(p.y - p.h / 2 - (e.y - e.h / 2)) < (p.h + e.h) * 0.42
        ) {
          this.damagePlayer(p, 14);
          p.vx = (p.x < e.x ? -1 : 1) * 260;
          p.vy = -240;
        }
      }
    }

    this.enemies = this.enemies.filter((e) => !e.defeated || e.spinTimer > 0);
  }

  private updateBoss(dt: number, _beatIndex: number): void {
    const b = this.boss;
    if (!b.active) return;

    b.animTime += dt;
    if (b.hurtTimer > 0) b.hurtTimer -= dt;
    if (b.attackingVisual > 0) b.attackingVisual -= dt;
    if (b.speechTimer > 0) b.speechTimer -= dt;
    if (b.speechTimer <= 0) b.speechText = null;

    if (b.defeated) {
      b.defeatTimer -= dt;
      if (Math.random() < 0.35) {
        this.spawnNotesBurst(b.x + (Math.random() - 0.5) * 90, b.y - 50 + (Math.random() - 0.5) * 60, 4, '#fde047');
      }
      if (b.defeatTimer <= 0 && !this.finished) {
        this.finished = true;
        audioEngine.playFanfare();
        this.cfg.onLevelComplete({
          levelIndex: this.level.index,
          levelName: this.level.name,
          bossName: b.def.name,
          bossDefeatQuote: b.def.defeatCry,
          score: this.score,
          decibelsEarned: this.decibelsEarned,
          perfectHits: this.perfectHits,
          harmonyHits: this.harmonyHits,
          maxCombo: this.maxCombo,
          victory: true,
          isFinalLevel: this.level.index === LEVELS.length - 1,
        });
      }
      return;
    }

    // Phase 2 trigger at 50% HP!
    if (b.phase === 1 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      b.speechText = b.def.phase2Cry;
      b.speechTimer = 3.2;
      this.addShake(9, 0.45);
      this.spawnNotesBurst(b.x, b.y - 50, 18, b.def.accentColor);
      audioEngine.playBassDrop();
    }

    const living = this.players.filter((p) => p.alive);
    const target = living[0];
    if (target) {
      b.facing = target.x < b.x ? -1 : 1;
    }

    const arenaMinX = this.level.arenaStartX + 40;
    const arenaMaxX = this.level.width - 70;

    // Boss movement styles per persona!
    if (b.def.id === 'pani_dyrektor') {
      // Glides across the disco floor with dramatic diva hops!
      const speed = b.phase === 2 ? 175 : 125;
      if (b.vx === 0) b.vx = -speed;
      b.x += b.vx * dt;
      if (b.x < arenaMinX + 45) b.vx = speed;
      if (b.x > arenaMaxX - 45) b.vx = -speed;
      b.vy += GRAVITY * dt;
      b.y += b.vy * dt;
      if (b.y >= 460) {
        b.y = 460;
        b.vy = Math.sin(b.animTime * 4.2) > 0.88 ? -390 : 0;
      }
    } else if (b.def.id === 'himen_disco') {
      const speed = b.phase === 2 ? 185 : 130;
      if (b.vx === 0) b.vx = -speed;
      b.x += b.vx * dt;
      if (b.x < arenaMinX + 40) b.vx = speed;
      if (b.x > arenaMaxX - 40) b.vx = -speed;
      b.vy += GRAVITY * dt;
      b.y += b.vy * dt;
      if (b.y >= 460) {
        b.y = 460;
        b.vy = Math.sin(b.animTime * 4) > 0.85 ? -440 : 0;
      }
    } else {
      const speed = b.def.id === 'kapelmajster_jan' ? (b.phase === 2 ? 105 : 72) : b.phase === 2 ? 155 : 105;
      if (target && b.superStage === 'none') {
        const dist = target.x - b.x;
        if (Math.abs(dist) > 260) {
          b.vx = Math.sign(dist) * speed;
        } else if (Math.abs(dist) < 130) {
          b.vx = -Math.sign(dist) * speed * 0.7;
        } else {
          b.vx *= 0.92;
        }
      } else if (b.superStage !== 'none') {
        b.vx *= 0.85;
      }
      b.x = Math.max(arenaMinX, Math.min(arenaMaxX, b.x + b.vx * dt));
      b.vy += GRAVITY * dt;
      b.y += b.vy * dt;
      if (b.y >= 460) {
        b.y = 460;
        b.vy = 0;
      }
    }

    // Handle active telegraphed Boss Super animation (Pięćdziesiątka / Nawodnienie / Cięcie Budżetowe)
    if (b.superStage === 'charge') {
      b.superTimer -= dt;
      if (b.superTimer <= 0 && target) {
        b.superStage = 'active';
        b.superTimer = 0.95;
        this.releaseBossSuper(b, target);
      }
    } else if (b.superStage === 'active') {
      b.superTimer -= dt;
      if (b.superTimer <= 0) {
        b.superStage = 'none';
      }
    }

    // Boss Attack Scheduler
    b.attackTimer -= dt;
    if (b.attackTimer <= 0 && target && b.superStage === 'none') {
      b.attackTimer = b.phase === 2 ? 1.65 : 2.25;
      b.attackingVisual = 0.55;
      b.attackKind = (b.attackKind + 1) % 3;

      if (!b.speechText && Math.random() < 0.7) {
        b.speechText = b.def.attackCries[b.attackKind % b.def.attackCries.length];
        b.speechTimer = 2.0;
      }

      this.executeBossAttack(b, target);
    }

    // Contact damage
    for (const p of living) {
      if (
        Math.abs(p.x - b.x) < (p.w + b.w) * 0.38 &&
        Math.abs(p.y - p.h / 2 - (b.y - b.h / 2)) < (p.h + b.h) * 0.4
      ) {
        this.damagePlayer(p, 18);
        p.vx = (p.x < b.x ? -1 : 1) * 320;
        p.vy = -290;
      }
    }
  }

  private releaseBossSuper(b: RuntimeBoss, target: RuntimePlayer): void {
    const dir = target.x < b.x ? -1 : 1;

    if (b.def.id === 'wojki') {
      // SUPER: PIĘĆDZIESIĄTKA -> Wypili wodę i ZIONĄ OGNIEM!
      b.speechText = 'BUCH!! OGNISTY ODDECH WÓJKÓW!!';
      b.speechTimer = 2.0;
      audioEngine.playFireBreath();
      this.addShake(9, 0.4);
      const count = b.phase === 2 ? 7 : 5;
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          fromPlayer: false,
          x: b.x + dir * (28 + i * 16),
          y: b.y - 54 + (i % 2 === 0 ? 8 : -8),
          vx: dir * (270 + i * 38),
          vy: (i - (count - 1) / 2) * 18,
          radius: 17,
          damage: 18,
          life: 2.3,
          maxLife: 2.3,
          pierce: 1,
          facing: dir,
          pitch: 'low',
          style: 'fire_breath',
          hitIds: new Set(),
        });
      }
    } else if (b.def.id === 'kapelmajster_jan') {
      // SUPER: NAWODNIENIE -> Komiczny łuk "wymiotów" z bąbelkami po całej arenie!
      b.speechText = 'BLEEEE!! PEŁNE NAWODNIENIE!!';
      b.speechTimer = 2.1;
      audioEngine.playSplashVomit();
      this.addShake(7, 0.35);
      const globs = b.phase === 2 ? 8 : 6;
      for (let i = 0; i < globs; i++) {
        this.projectiles.push({
          fromPlayer: false,
          x: b.x + dir * 28,
          y: b.y - 76,
          vx: dir * (160 + i * 52),
          vy: -240 - (i % 3) * 65,
          radius: 14,
          damage: 17,
          life: 3.0,
          maxLife: 3.0,
          pierce: 1,
          facing: dir,
          pitch: 'low',
          style: 'vomit_wave',
          bounces: true,
          hitIds: new Set(),
        });
      }
    } else if (b.def.id === 'pani_dyrektor') {
      // SUPER: CIĘCIE BUDŻETOWE -> Rzuca ogromnymi przekreślonymi kartkami budżetowymi!
      b.speechText = 'CIĘCIE BUDŻETOWE!! PRZEKREŚLAM!!';
      b.speechTimer = 2.1;
      audioEngine.playPaperSlash();
      this.addShake(8, 0.3);
      const sheets = b.phase === 2 ? 4 : 3;
      for (let i = 0; i < sheets; i++) {
        const dx = target.x - b.x;
        const dy = target.y - 34 - (b.y - 68) + (i - (sheets - 1) / 2) * 55;
        const len = Math.max(1, Math.hypot(dx, dy));
        this.projectiles.push({
          fromPlayer: false,
          x: b.x + dir * 32,
          y: b.y - 68,
          vx: (dx / len) * (310 + i * 25),
          vy: (dy / len) * (310 + i * 25),
          radius: 17,
          damage: 19,
          life: 2.8,
          maxLife: 2.8,
          pierce: 1,
          facing: dir,
          pitch: 'mid',
          style: 'budget_cut',
          hitIds: new Set(),
        });
      }
    }
  }

  private executeBossAttack(b: RuntimeBoss, target: RuntimePlayer): void {
    const dir = target.x < b.x ? -1 : 1;
    const count = b.phase === 2 ? 4 : 3;

    if (b.def.id === 'wojki') {
      if (b.attackKind === 2) {
        // Trigger SUPER: PIĘĆDZIESIĄTKA (pour water -> drink -> breathe fire!)
        b.superStage = 'charge';
        b.superTimer = 0.85;
        b.attackTimer = 2.9;
        b.speechText = 'POLEWAMY PO PIĘĆDZIESIĄTCE! ZDROWIE!';
        b.speechTimer = 1.6;
        audioEngine.playPickup();
        return;
      }
      // Normal attack: 3 uncles blast notes from baritone horn, tenor horn & tenor sax!
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          fromPlayer: false,
          x: b.x + (i - 1) * 28,
          y: b.y - 54 - i * 8,
          vx: dir * (250 + i * 48),
          vy: (i - 1) * 45,
          radius: 12,
          damage: 15,
          life: 2.7,
          maxLife: 2.7,
          pierce: 1,
          facing: dir,
          pitch: i === 0 ? 'low' : 'mid',
          style: 'enemy_note',
          waveAmp: i === 1 ? 34 : undefined,
          baseY: b.y - 54,
          hitIds: new Set(),
        });
      }
      audioEngine.playInstrumentBlast('bass_cone', 'low', 'GOOD');
      return;
    }

    if (b.def.id === 'kapelmajster_jan') {
      if (b.attackKind === 2) {
        // Trigger SUPER: NAWODNIENIE (turns green -> vomits!)
        b.superStage = 'charge';
        b.superTimer = 0.85;
        b.attackTimer = 3.0;
        b.speechText = 'OJ... ZA DUŻO WODY... NAWODNIENIE!!';
        b.speechTimer = 1.6;
        audioEngine.playComicalBonk();
        return;
      }
      // Normal attack: Throws sacral organ music chords!
      for (let i = -1; i <= 1; i++) {
        this.projectiles.push({
          fromPlayer: false,
          x: b.x + dir * 34,
          y: b.y - 68 + i * 26,
          vx: dir * (240 + (b.phase === 2 ? 45 : 0)),
          vy: i * 45,
          radius: 13,
          damage: 16,
          life: 2.8,
          maxLife: 2.8,
          pierce: 1,
          facing: dir,
          pitch: 'low',
          style: 'sacral_note',
          hitIds: new Set(),
        });
      }
      if (b.phase === 2 && this.enemies.length < 2) {
        this.enemies.push(this.makeEnemy('clarinet_runner', b.x + dir * 55, 460));
      }
      audioEngine.playInstrumentBlast('trombone_slide', 'low', 'GOOD');
      return;
    }

    if (b.def.id === 'pani_dyrektor') {
      if (b.attackKind === 2) {
        // Trigger SUPER: CIĘCIE BUDŻETOWE (crosses out paper with red X & throws it!)
        b.superStage = 'charge';
        b.superTimer = 0.8;
        b.attackTimer = 2.8;
        b.speechText = 'WYCIĄGAM CZERWONY MARKER... CIĘCIE!';
        b.speechTimer = 1.5;
        audioEngine.playPaperSlash();
        return;
      }
      // Normal attack: Opera Singing vocal waves!
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          fromPlayer: false,
          x: b.x + dir * 32,
          y: b.y - 66,
          vx: dir * (260 + i * 50),
          vy: 0,
          radius: 18,
          damage: 16,
          life: 2.6,
          maxLife: 2.6,
          pierce: 1,
          facing: dir,
          pitch: 'high',
          style: 'sing_wave',
          waveAmp: 42,
          baseY: b.y - 66 + (i - 1) * 18,
          hitIds: new Set(),
        });
      }
      audioEngine.playOperaSing();
      return;
    }

    if (b.def.id === 'himen_disco') {
      // COMICAL HIMEN #1: Disco ball radial bass bursts!
      const orbs = b.phase === 2 ? 7 : 5;
      for (let i = 0; i < orbs; i++) {
        const ang = -Math.PI * 0.15 - (Math.PI * 0.7 * i) / (orbs - 1);
        this.projectiles.push({
          fromPlayer: false,
          x: b.x,
          y: b.y - 78,
          vx: Math.cos(ang) * 260 * (dir === 1 ? -1 : 1),
          vy: Math.sin(ang) * 260,
          radius: 14,
          damage: 15,
          life: 2.9,
          maxLife: 2.9,
          pierce: 1,
          facing: dir,
          pitch: 'mid',
          style: 'boss_orb',
          bounces: true,
          hitIds: new Set(),
        });
      }
    } else if (b.def.id === 'himen_kucharz') {
      // COMICAL HIMEN #2: Bouncing spicy bass-meatballs + horizontal soup-steam wave!
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          fromPlayer: false,
          x: b.x + dir * 32,
          y: b.y - 72,
          vx: dir * (180 + i * 75),
          vy: -310 - i * 35,
          radius: 15,
          damage: 17,
          life: 3.3,
          maxLife: 3.3,
          pierce: 1,
          facing: dir,
          pitch: 'low',
          style: 'boss_orb',
          bounces: true,
          hitIds: new Set(),
        });
      }
      this.projectiles.push({
        fromPlayer: false,
        x: b.x + dir * 38,
        y: 432,
        vx: dir * 330,
        vy: 0,
        radius: 18,
        damage: 17,
        life: 2.5,
        maxLife: 2.5,
        pierce: 1,
        facing: dir,
        pitch: 'mid',
        style: 'bass_cone',
        hitIds: new Set(),
      });
    } else {
      // COMICAL HIMEN #3: himen_szlafrok — Leaping pajama slam + Boss Basowe Uderzenie!
      if (b.attackKind === 0) {
        b.vy = -520;
        for (const sdir of [-1, 1] as const) {
          this.projectiles.push({
            fromPlayer: false,
            x: b.x + sdir * 30,
            y: 435,
            vx: sdir * 320,
            vy: 0,
            radius: 22,
            damage: 19,
            life: 2.6,
            maxLife: 2.6,
            pierce: 1,
            facing: sdir,
            pitch: 'low',
            style: 'bass_cone',
            hitIds: new Set(),
          });
        }
        this.addShake(8, 0.3);
      } else {
        // Fluffy pillow-notes volley
        for (let i = -2; i <= 2; i++) {
          this.projectiles.push({
            fromPlayer: false,
            x: b.x + dir * 34,
            y: b.y - 68,
            vx: dir * 280,
            vy: i * 68,
            radius: 14,
            damage: 16,
            life: 2.6,
            maxLife: 2.6,
            pierce: 1,
            facing: dir,
            pitch: 'low',
            style: 'boss_orb',
            hitIds: new Set(),
          });
        }
      }
    }

    audioEngine.playInstrumentBlast('bass_cone', 'low', 'GOOD');
  }

  private updateProjectiles(dt: number): void {
    const livingPlayers = this.players.filter((p) => p.alive);

    for (const pr of this.projectiles) {
      pr.life -= dt;

      if (pr.homing && pr.fromPlayer) {
        // Gently steer toward nearest active enemy or boss
        let targetX: number | null = null;
        let targetY: number | null = null;
        let bestDist = 420;
        for (const e of this.enemies) {
          if (e.defeated) continue;
          const d = Math.hypot(e.x - pr.x, e.y - 26 - pr.y);
          if (d < bestDist) {
            bestDist = d;
            targetX = e.x;
            targetY = e.y - 26;
          }
        }
        if (this.boss.active && !this.boss.defeated) {
          const d = Math.hypot(this.boss.x - pr.x, this.boss.y - 52 - pr.y);
          if (d < bestDist) {
            targetX = this.boss.x;
            targetY = this.boss.y - 52;
          }
        }
        if (targetX !== null && targetY !== null) {
          const desiredAngle = Math.atan2(targetY - pr.y, targetX - pr.x);
          const speed = Math.hypot(pr.vx, pr.vy);
          pr.vx += (Math.cos(desiredAngle) * speed - pr.vx) * Math.min(1, dt * 6);
          pr.vy += (Math.sin(desiredAngle) * speed - pr.vy) * Math.min(1, dt * 6);
        }
      }

      if (pr.bounces) {
        pr.vy += 680 * dt;
      }

      pr.x += pr.vx * dt;
      if (pr.waveAmp && pr.baseY !== undefined) {
        pr.y = pr.baseY + Math.sin((pr.maxLife - pr.life) * 8) * pr.waveAmp;
      } else {
        pr.y += pr.vy * dt;
      }

      if (pr.bounces && pr.y >= 446) {
        pr.y = 446;
        pr.vy = -Math.abs(pr.vy) * 0.78;
      }

      if (pr.fromPlayer) {
        // Hit enemies!
        for (const e of this.enemies) {
          if (e.defeated || pr.hitIds.has(e.id)) continue;
          const dist = Math.hypot(pr.x - e.x, pr.y - (e.y - e.h * 0.5));
          if (dist < pr.radius + e.w * 0.55) {
            pr.hitIds.add(e.id);
            pr.pierce--;
            const weakBonus = e.weakPitch && e.weakPitch === pr.pitch ? 1.45 : 1;
            const dmg = Math.round(pr.damage * weakBonus);
            e.hp -= dmg;
            e.hurtTimer = 0.16;
            e.x += pr.facing * (pr.style === 'super_wave' ? 32 : 14);
            this.spawnNotesBurst(e.x, e.y - 26, 5, PITCH_LABELS[pr.pitch].color);
            this.addFloating(
              e.x,
              e.y - 54,
              weakBonus > 1 ? `${dmg} KRYT!` : `${dmg}`,
              weakBonus > 1 ? '#fde047' : '#ffffff',
              weakBonus > 1 ? 15 : 13
            );

            if (e.hp <= 0) {
              e.defeated = true;
              e.spinTimer = 1.1;
              e.vx = pr.facing * (280 + Math.random() * 140);
              e.vy = -380 - Math.random() * 120;
              const db = e.kind === 'tuba_tank' ? 22 : 12;
              this.decibelsEarned += db;
              this.score += db * 15;
              audioEngine.playEnemyDefeat();
              this.addFloating(e.x, e.y - 72, `+${db} dB`, '#facc15', 14);
              this.spawnNotesBurst(e.x, e.y - 30, 10, '#facc15');
            }
            if (pr.pierce <= 0) {
              pr.life = 0;
              break;
            }
          }
        }

        // Hit Boss!
        if (this.boss.active && !this.boss.defeated && !pr.hitIds.has(999999)) {
          const b = this.boss;
          const dist = Math.hypot(pr.x - b.x, pr.y - (b.y - b.h * 0.52));
          if (dist < pr.radius + b.w * 0.58) {
            pr.hitIds.add(999999);
            pr.pierce--;
            const weakBonus = b.def.weakPitch === pr.pitch ? 1.4 : 1;
            const dmg = Math.round(pr.damage * weakBonus);
            b.hp = Math.max(0, b.hp - dmg);
            b.hurtTimer = 0.14;
            this.score += dmg * 4;
            this.spawnNotesBurst(b.x, b.y - 56, 7, PITCH_LABELS[pr.pitch].color);
            this.addFloating(
              b.x + (Math.random() - 0.5) * 30,
              b.y - 98,
              weakBonus > 1 ? `${dmg} SŁABY TON!` : `${dmg}`,
              weakBonus > 1 ? '#fde047' : '#f8fafc',
              weakBonus > 1 ? 16 : 14
            );
            if (pr.pierce <= 0) pr.life = 0;

            if (b.hp <= 0) {
              b.defeated = true;
              b.defeatTimer = 2.6;
              b.speechText = b.def.defeatCry;
              b.speechTimer = 3.0;
              this.decibelsEarned += 110 + this.level.index * 45;
              this.score += 2500;
              this.addShake(16, 0.8);
              audioEngine.playBassDrop();
              this.projectiles = [];
            }
          }
        }
      } else {
        // Enemy projectile hitting players
        for (const p of livingPlayers) {
          const dist = Math.hypot(pr.x - p.x, pr.y - (p.y - p.h * 0.5));
          if (dist < pr.radius + p.w * 0.45) {
            this.damagePlayer(p, pr.damage);
            pr.life = 0;
            break;
          }
        }
      }
    }

    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
  }

  private updatePickups(): void {
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - pk.x, p.y - 26 - pk.y) < 34) {
          pk.collected = true;
          audioEngine.playPickup();
          if (pk.kind === 'decibel') {
            this.decibelsEarned += 25;
            this.score += 300;
            this.addFloating(pk.x, pk.y - 20, '+25 dB!', '#facc15', 14);
          } else if (pk.kind === 'health') {
            p.hp = Math.min(p.maxHp, p.hp + 38);
            this.addFloating(pk.x, pk.y - 20, 'ZIMNE PIWKO! +38 HP!', '#4ade80', 14);
          } else if (pk.kind === 'patolog') {
            p.patologTimer = 5.0;
            p.smokeEmitTimer = 0;
            p.energy = Math.min(p.maxEnergy, p.energy + 18);
            p.speechText = 'PATOLOG! DYM Z SUZAFONU I TEMPO W GÓRĘ!';
            p.speechTimer = 2.6;
            audioEngine.setTempoMultiplier(1.38);
            this.addFloating(pk.x, pk.y - 24, 'PATOLOG! 5s ENERGIA + TEMPO!', '#e2e8f0', 15);
            for (let i = 0; i < 10; i++) {
              this.particles.push({
                x: pk.x + (Math.random() - 0.5) * 18,
                y: pk.y + (Math.random() - 0.5) * 12,
                vx: (Math.random() - 0.5) * 65,
                vy: -40 - Math.random() * 55,
                size: 6 + Math.random() * 5,
                color: i % 2 === 0 ? '#e2e8f0' : '#94a3b8',
                life: 0.9,
                maxLife: 0.9,
                isSmoke: true,
              });
            }
          } else {
            p.energy = Math.min(p.maxEnergy, p.energy + 45);
            this.addFloating(pk.x, pk.y - 20, '+45 ENERGII!', '#38bdf8', 14);
          }
          this.spawnNotesBurst(pk.x, pk.y, 8, '#fde047');
        }
      }
    }
  }

  private updateHazards(): void {
    for (const h of this.level.hazards) {
      const angle = Math.sin(this.elapsed * h.speed + h.phase) * 0.85;
      const bobX = h.x + Math.sin(angle) * h.length;
      const bobY = h.y + Math.cos(angle) * h.length;
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - bobX, p.y - 28 - bobY) < 28) {
          this.damagePlayer(p, 15);
          p.vx = (p.x < bobX ? -1 : 1) * 280;
          p.vy = -260;
        }
      }
    }
  }

  private updateParticlesAndText(dt: number): void {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.isSmoke) {
        pt.vy -= 26 * dt; // Smoke drifts gently upward and expands!
        pt.vx *= Math.pow(0.25, dt);
        pt.size += dt * 7.5;
      } else {
        pt.vy += 320 * dt;
      }
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.y += ft.vy * dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private emitHud(): void {
    const beat = audioEngine.getBeatState();
    const maxPlayerX = Math.max(...this.players.map((p) => p.x), 0);
    this.cfg.onHudUpdate({
      levelIndex: this.level.index,
      levelName: this.level.name,
      score: this.score,
      decibelsEarned: this.decibelsEarned,
      bpm: beat.bpm,
      beatPhase: beat.beatPhase,
      beatIndex: beat.beatIndex,
      targetPitch: beat.targetPitch,
      players: this.players.map((p) => ({
        slot: p.slot,
        heroId: p.hero.id,
        heroName: p.hero.name,
        instrument: p.hero.instrument,
        hp: p.hp,
        maxHp: p.maxHp,
        energy: p.energy,
        maxEnergy: p.maxEnergy,
        pitch: p.pitch,
        combo: p.combo,
        alive: p.alive,
        respawnTimer: Math.ceil(p.respawnTimer),
        lastGrade: p.lastGrade,
        lastHarmony: p.lastHarmony,
        patologTimer: p.patologTimer,
      })),
      boss: this.boss.active
        ? {
            active: true,
            id: this.boss.def.id,
            name: this.boss.def.name,
            title: this.boss.def.title,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            weakPitch: this.boss.def.weakPitch,
            phase: this.boss.phase,
          }
        : null,
      paused: this.paused,
      bossWarning: this.bossWarningTimer > 0,
      progress: Math.min(1, maxPlayerX / this.level.arenaStartX),
    });
  }

  // =========================================================================
  // RENDERING (Full HD 1920x1080 Hi-Bit 4x Pixel-Art Canvas)
  // =========================================================================
  private render(): void {
    const ctx = this.ctx;
    const beat = audioEngine.getBeatState();
    const beatPulse = 1 - Math.min(1, beat.beatPhase * 2.4);

    ctx.save();
    ctx.scale(this.renderScale, this.renderScale);

    if (this.shakeTimer > 0) {
      const ox = (Math.random() - 0.5) * this.shakeMag * 2;
      const oy = (Math.random() - 0.5) * this.shakeMag * 2;
      ctx.translate(Math.round(ox * 2) / 2, Math.round(oy * 2) / 2);
    }

    this.drawBackground(ctx, beatPulse);

    ctx.save();
    ctx.translate(-Math.round(this.cameraX * 2) / 2, 0);

    this.drawPlatforms(ctx, beatPulse);
    this.drawHazards(ctx);
    this.drawPickups(ctx);

    // Draw enemies
    for (const e of this.enemies) {
      if (e.x < this.cameraX - 120 || e.x > this.cameraX + WORLD_W + 120) continue;
      drawEnemyPixelSprite(ctx, e.x, e.y, e.kind, {
        facing: e.facing,
        walkPhase: e.walkPhase,
        hurtFlash: e.hurtTimer > 0,
        beatPulse,
        spinAngle: e.defeated ? e.spinAngle : undefined,
      });
      if (!e.defeated && (e.hp < e.maxHp || e.kind === 'tuba_tank')) {
        const bw = 34;
        ctx.fillStyle = '#090712';
        ctx.fillRect(Math.round(e.x - bw / 2) - 1, Math.round(e.y - e.h - 15), bw + 2, 7);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - e.h - 14), Math.round((bw * e.hp) / e.maxHp), 5);
      }
    }

    // Draw Boss
    if (this.boss.active || this.boss.x < this.cameraX + WORLD_W + 120) {
      drawBossPixelSprite(ctx, this.boss.x, this.boss.y, this.boss.def.id, {
        facing: this.boss.facing,
        animTime: this.boss.animTime,
        hurtFlash: this.boss.hurtTimer > 0,
        attacking: this.boss.attackingVisual > 0,
        phase: this.boss.phase,
        beatPulse,
        superStage: this.boss.superStage,
      });
      if (this.boss.speechText) {
        drawSpeechBubble(ctx, this.boss.x, this.boss.y - 146, this.boss.speechText, this.boss.def.accentColor);
      }
    }

    // Draw Players
    for (const p of this.players) {
      if (!p.alive) continue;
      if (p.invulnTimer > 0 && Math.floor(this.elapsed * 20) % 2 === 0) continue;

      drawHeroPixelSprite(ctx, p.x, p.y, p.hero.id, p.appearance, {
        facing: p.facing,
        scale: 2.5,
        walkPhase: p.walkPhase,
        blowing: p.blowingTimer,
        hurtFlash: p.invulnTimer > 0.85,
        beatPulse,
        superFlash: p.superFlashTimer > 0 || p.energy >= 100,
        slotBadge: this.cfg.coopEnabled ? (p.slot === 1 ? 'P1' : 'P2') : undefined,
      });

      if (p.speechText) {
        drawSpeechBubble(ctx, p.x, p.y - 98, p.speechText, p.hero.accentColor);
      }
    }

    // Draw Projectiles
    for (const pr of this.projectiles) {
      drawSonicProjectile(ctx, pr.x, pr.y, pr.radius, pr.style, pr.pitch, pr.facing, this.elapsed);
    }

    // Draw Particles
    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = pt.isSmoke ? alpha * 0.76 : alpha;
      ctx.fillStyle = pt.color;
      if (pt.noteGlyph) {
        ctx.font = `bold ${Math.round(pt.size * 1.9)}px "Pixelify Sans", monospace`;
        ctx.fillText(pt.noteGlyph, Math.round(pt.x), Math.round(pt.y));
      } else if (pt.isSmoke) {
        const s = Math.round(pt.size);
        const rx = Math.round(pt.x - s / 2);
        const ry = Math.round(pt.y - s / 2);
        ctx.fillRect(rx, ry, s, s);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(rx + 2, ry + 2, Math.max(2, s - 4), Math.max(2, s - 4));
      } else {
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(pt.size), Math.round(pt.size));
      }
    }
    ctx.globalAlpha = 1;

    // Draw Floating Texts
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `bold ${ft.size}px "Pixelify Sans", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090712';
      ctx.fillText(ft.text, Math.round(ft.x) + 1.5, Math.round(ft.y) + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;

    ctx.restore(); // end camera transform
    ctx.restore(); // end PIXEL_DENSITY + shake transform
  }

  private drawBackground(ctx: CanvasRenderingContext2D, beatPulse: number): void {
    const lv = this.level;
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, lv.skyTop);
    grad.addColorStop(1, lv.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Crisp Hi-Bit twinkling background stars / stage lights
    const starShift = this.cameraX * 0.08;
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 97 - starShift) % WORLD_W + WORLD_W) % WORLD_W;
      const sy = 22 + ((i * 43) % 190);
      const twinkle = (Math.sin(this.elapsed * 3 + i) + 1) * 0.5;
      ctx.fillStyle = i % 3 === 0 ? `rgba(253, 224, 71, ${0.25 + twinkle * 0.5})` : `rgba(255,255,255,${0.2 + twinkle * 0.4})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 4 === 0 ? 2 : 1.5, i % 4 === 0 ? 2 : 1.5);
    }

    // Beat-pulsing retro pixel equalizer skyline in far parallax (4x segmented LED blocks!)
    const parallaxFar = this.cameraX * 0.2;
    const barCount = 34;
    const barW = 32;
    for (let i = 0; i < barCount; i++) {
      const bx = Math.round(i * barW - (parallaxFar % barW));
      const baseH = 68 + ((i * 53) % 116);
      const pulseH = Math.round(baseH + beatPulse * 26 * ((i % 3) + 1) * 0.48);
      const segments = Math.floor(pulseH / 8);
      for (let seg = 0; seg < segments; seg++) {
        const sy = WORLD_H - (seg + 1) * 8;
        ctx.fillStyle =
          lv.theme === 'parade'
            ? seg > segments - 3
              ? 'rgba(253, 224, 71, 0.24)'
              : 'rgba(245, 158, 11, 0.14)'
            : lv.theme === 'factory'
            ? seg > segments - 3
              ? 'rgba(251, 146, 60, 0.24)'
              : 'rgba(234, 88, 12, 0.14)'
            : seg > segments - 3
            ? 'rgba(254, 240, 138, 0.24)'
            : 'rgba(234, 179, 8, 0.14)';
        ctx.fillRect(bx, sy, barW - 6, 5.5);
      }
    }

    // Mid parallax themed architecture with 4x pixel details
    const parallaxMid = this.cameraX * 0.45;
    for (let i = -1; i < 10; i++) {
      const mx = Math.round(i * 180 - (parallaxMid % 180));
      if (lv.theme === 'parade') {
        ctx.fillStyle = 'rgba(23, 20, 62, 0.8)';
        ctx.fillRect(mx + 20, 198, 20, 282);
        ctx.fillRect(mx + 130, 198, 20, 282);
        ctx.fillRect(mx + 18, 186, 134, 24);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.fillRect(mx + 23, 198, 3, 282);
        ctx.fillRect(mx + 133, 198, 3, 282);
        ctx.fillRect(mx + 20, 188, 130, 3);
        // Festive pennant banners with stitched gold trim
        ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#ec4899';
        ctx.fillRect(mx + 48, 210, 18, 14);
        ctx.fillRect(mx + 51, 224, 12, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(mx + 92, 210, 18, 14);
        ctx.fillRect(mx + 95, 224, 12, 4);
      } else if (lv.theme === 'factory') {
        ctx.fillStyle = 'rgba(54, 18, 8, 0.82)';
        ctx.fillRect(mx + 28, 76, 30, 404);
        ctx.fillRect(mx + 78, 126, 26, 354);
        ctx.fillStyle = 'rgba(251, 146, 60, 0.3)';
        ctx.fillRect(mx + 33, 76, 6, 404);
        ctx.fillRect(mx + 82, 126, 5, 354);
        // Pipe flanges & rivets
        ctx.fillStyle = 'rgba(180, 83, 9, 0.7)';
        ctx.fillRect(mx + 22, 118, 42, 10);
        ctx.fillRect(mx + 72, 178, 38, 10);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(mx + 25, 121, 3, 3);
        ctx.fillRect(mx + 58, 121, 3, 3);
      } else {
        ctx.fillStyle = 'rgba(127, 29, 29, 0.62)';
        ctx.fillRect(mx + 10, 0, 36, 460);
        ctx.fillStyle = 'rgba(185, 28, 28, 0.45)';
        ctx.fillRect(mx + 16, 0, 8, 460);
        ctx.fillRect(mx + 30, 0, 6, 460);
        // Crystal chandelier
        ctx.fillStyle = 'rgba(234, 179, 8, 0.55)';
        ctx.fillRect(mx + 88, 0, 4, 84);
        ctx.fillRect(mx + 64, 84, 52, 9);
        ctx.fillStyle = beatPulse > 0.5 ? '#fef9c3' : '#f59e0b';
        ctx.fillRect(mx + 68, 72, 5, 12);
        ctx.fillRect(mx + 87.5, 70, 5, 14);
        ctx.fillRect(mx + 107, 72, 5, 12);
      }
    }

    // Floating musical staff lines subtly across sky
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(0, 82 + s * 14, WORLD_W, 1.5);
    }
  }

  private drawPlatforms(ctx: CanvasRenderingContext2D, beatPulse: number): void {
    for (const p of this.platforms) {
      if (p.x + p.w < this.cameraX - 40 || p.x > this.cameraX + WORLD_W + 40) continue;
      const x = Math.round(p.x);
      const y = Math.round(p.y);

      if (p.kind === 'bounce') {
        // Detailed Timpani Kettle Drum Trampoline with brass lugs!
        const sq = Math.round(p.bounceSquash * 6);
        ctx.fillStyle = '#090712';
        ctx.fillRect(x - 1, y + sq - 1, p.w + 2, p.h - sq + 2);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x + 4, y + 6 + sq, p.w - 8, p.h - 6 - sq);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x + 8, y + 7 + sq, p.w - 16, p.h - 9 - sq);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x, y + sq, p.w, 8);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(x + 4, y + 1.5 + sq, p.w - 8, 4);
        // Tension lugs
        ctx.fillStyle = '#fde047';
        for (let lx = x + 10; lx < x + p.w - 10; lx += 16) {
          ctx.fillRect(lx, y + 8 + sq, 3, p.h - 10 - sq);
        }
      } else if (p.kind === 'beat_even' || p.kind === 'beat_odd') {
        const col = p.kind === 'beat_even' ? '#38bdf8' : '#f472b6';
        if (p.solid) {
          ctx.fillStyle = '#090712';
          ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
          ctx.fillStyle = col;
          ctx.fillRect(x, y, p.w, p.h);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + 3, y + 2.5, p.w - 6, 3.5);
          ctx.fillStyle = 'rgba(9,7,18,0.28)';
          for (let bx = x + 10; bx < x + p.w - 8; bx += 18) {
            ctx.fillRect(bx, y + 9, 8, 5);
          }
        } else {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.strokeRect(x + 1, y + 1, p.w - 2, p.h - 2);
          ctx.setLineDash([]);
        }
      } else if (p.kind === 'crumble') {
        if (p.crumbleState === 'gone') continue;
        const jiggle = p.crumbleState === 'shaking' ? (Math.random() - 0.5) * 5 : 0;
        const cx = Math.round(x + jiggle);
        ctx.fillStyle = '#090712';
        ctx.fillRect(cx - 1, y - 1, p.w + 2, p.h + 2);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(cx, y, p.w, p.h);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx + 2, y + 4, p.w - 4, 1.5);
        ctx.fillRect(cx + 2, y + 9.5, p.w - 4, 1.5);
        ctx.fillRect(cx + 2, y + 15, p.w - 4, 1.5);
        // Little musical note dots printed on the crumbling sheet music!
        for (let nx = cx + 14; nx < cx + p.w - 14; nx += 28) {
          ctx.fillRect(nx, y + 7, 4, 4);
          ctx.fillRect(nx + 3, y + 2, 1.5, 8);
        }
      } else if (p.kind === 'moving') {
        ctx.fillStyle = '#090712';
        ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
        ctx.fillStyle = '#312e81';
        ctx.fillRect(x, y, p.w, p.h);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x, y, p.w, 5);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x + 2, y + 1, p.w - 4, 1.5);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x + 8, y + p.h - 4, 8, 4);
        ctx.fillRect(x + p.w - 16, y + p.h - 4, 8, 4);
      } else {
        // Detailed Concert Stage / Foundry / Parade Ground with pixel masonry & brass trim
        ctx.fillStyle = '#090712';
        ctx.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
        ctx.fillStyle = this.level.groundColor;
        ctx.fillRect(x, y, p.w, p.h);
        // Subtle pixel plank/brick courses
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (let row = 22; row < p.h; row += 18) {
          ctx.fillRect(x, y + row, p.w, 2);
          const stagger = (row / 18) % 2 === 0 ? 0 : 18;
          for (let col = x + stagger; col < x + p.w; col += 36) {
            ctx.fillRect(col, y + row, 2, 18);
          }
        }
        // Top decorative brass & stage edge
        ctx.fillStyle = this.level.accentColor;
        ctx.fillRect(x, y, p.w, 8);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(x, y + 1, p.w, 2);
        ctx.fillStyle = beatPulse > 0.65 ? '#fef08a' : '#d97706';
        for (let tx = x + 8; tx < x + p.w - 12; tx += 36) {
          ctx.fillRect(tx, y + 12, 16, 4);
        }
      }
    }
  }

  private drawHazards(ctx: CanvasRenderingContext2D): void {
    for (const h of this.level.hazards) {
      if (h.x < this.cameraX - 180 || h.x > this.cameraX + WORLD_W + 180) continue;
      const angle = Math.sin(this.elapsed * h.speed + h.phase) * 0.85;
      const bobX = h.x + Math.sin(angle) * h.length;
      const bobY = h.y + Math.cos(angle) * h.length;

      // Metronome arm
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(bobX, bobY);
      ctx.stroke();

      // Pivot block
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(h.x - 10, h.y - 8, 20, 14);

      // Spiky brass metronome weight
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(Math.round(bobX - 14), Math.round(bobY - 14), 28, 28);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(bobX - 6), Math.round(bobY - 6), 12, 12);
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D): void {
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      const py = pk.y + Math.sin(this.elapsed * 4 + pk.bobOffset) * 5;
      drawPickupPixelSprite(ctx, pk.x, py, pk.kind, this.elapsed);
    }
  }
}
