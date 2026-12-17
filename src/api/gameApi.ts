import {
  AudioUpgrades,
  HatId,
  HeroAppearance,
  HeroId,
  PlayerSaveData,
  RunSummary,
} from '../game/types';

const PLAYER_ID_STORAGE_KEY = 'himen_webapi_player_id';

export interface ProfileResponse {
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

export function getOrCreateClientPlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{3,48}$/.test(existing)) {
      return existing;
    }
    const generated = `muzyk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(PLAYER_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'muzyk_guest_1';
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let message = `Błąd Web API (${res.status})`;
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData.error) message = errData.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const gameApi = {
  fetchProfile(playerId: string): Promise<ProfileResponse> {
    return apiFetch<ProfileResponse>(`/api/profile/${encodeURIComponent(playerId)}`);
  },

  updateSettings(
    playerId: string,
    payload: Partial<Pick<PlayerSaveData, 'selectedP1Hero' | 'selectedP2Hero' | 'coopEnabled'>>
  ): Promise<ProfileResponse> {
    return apiFetch<ProfileResponse>(`/api/profile/${encodeURIComponent(playerId)}/settings`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  updateAppearance(
    playerId: string,
    slot: 1 | 2,
    appearance: HeroAppearance
  ): Promise<ProfileResponse> {
    return apiFetch<ProfileResponse>(`/api/profile/${encodeURIComponent(playerId)}/appearance`, {
      method: 'PUT',
      body: JSON.stringify({ slot, appearance }),
    });
  },

  buyHat(playerId: string, hat: HatId, equipSlot: 1 | 2): Promise<ProfileResponse> {
    return apiFetch<ProfileResponse>(`/api/profile/${encodeURIComponent(playerId)}/buy-hat`, {
      method: 'POST',
      body: JSON.stringify({ hat, equipSlot }),
    });
  },

  buyUpgrade(playerId: string, key: keyof AudioUpgrades): Promise<ProfileResponse> {
    return apiFetch<ProfileResponse>(`/api/profile/${encodeURIComponent(playerId)}/buy-upgrade`, {
      method: 'POST',
      body: JSON.stringify({ key }),
    });
  },

  submitRunResult(
    playerId: string,
    summary: RunSummary,
    heroId: HeroId,
    coop: boolean
  ): Promise<{
    profile: ProfileResponse;
    decibelsAwarded: number;
    leaderboard: LeaderboardEntry[];
  }> {
    return apiFetch(`/api/profile/${encodeURIComponent(playerId)}/run-result`, {
      method: 'POST',
      body: JSON.stringify({
        levelIndex: summary.levelIndex,
        score: summary.score,
        decibelsEarned: summary.decibelsEarned,
        perfectHits: summary.perfectHits,
        harmonyHits: summary.harmonyHits,
        maxCombo: summary.maxCombo,
        victory: summary.victory,
        heroId,
        coop,
      }),
    });
  },

  fetchLeaderboard(): Promise<{ entries: LeaderboardEntry[] }> {
    return apiFetch<{ entries: LeaderboardEntry[] }>('/api/leaderboard');
  },
};
