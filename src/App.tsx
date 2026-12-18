import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  User,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { gameApi, getOrCreateClientPlayerId, LeaderboardEntry } from './api/gameApi';
import { BossPreview, CharacterPreview } from './components/CharacterPreview';
import { GameCanvas } from './components/GameCanvas';
import { ShopAndWardrobe } from './components/ShopAndWardrobe';
import { audioEngine } from './game/audio';
import { LEVELS } from './game/levels';
import {
  AudioUpgrades,
  BOSSES,
  DEFAULT_SAVE,
  GameScreen,
  HatId,
  HEROES,
  HeroAppearance,
  HeroId,
  PlayerSaveData,
  RunSummary,
} from './game/types';

const BANNER_SRC = '/src/assets/images/himen_white_sousaphone_1797523390860.jpg';

export default function App() {
  const playerIdRef = useRef<string>(getOrCreateClientPlayerId());
  const [save, setSave] = useState<PlayerSaveData>(DEFAULT_SAVE);
  const [unlockedHats, setUnlockedHats] = useState<HatId[]>(['none', 'cap']);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [loadingProfile, setLoadingProfile] = useState<boolean>(true);

  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [selectedLevel, setSelectedLevel] = useState<number>(0);
  const [runKey, setRunKey] = useState<number>(1);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [bannerError, setBannerError] = useState<boolean>(false);

  // Sync profile & leaderboard from Express Web API on boot
  useEffect(() => {
    let active = true;
    const pid = playerIdRef.current;

    Promise.all([gameApi.fetchProfile(pid), gameApi.fetchLeaderboard()])
      .then(([profile, lb]) => {
        if (!active) return;
        setSave(profile.save);
        setUnlockedHats(profile.unlockedHats);
        setLeaderboard(lb.entries);
        setApiError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setApiError(err instanceof Error ? err.message : 'Nie udało się połączyć z Web API.');
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
  };

  const updateSettingsViaApi = (
    patch: Partial<Pick<PlayerSaveData, 'selectedP1Hero' | 'selectedP2Hero' | 'coopEnabled'>>
  ) => {
    setSave((prev) => ({ ...prev, ...patch }));
    void gameApi
      .updateSettings(playerIdRef.current, patch)
      .then((profile) => {
        setSave(profile.save);
        setApiError(null);
      })
      .catch((err: unknown) => {
        setApiError(err instanceof Error ? err.message : 'Błąd zapisu ustawień.');
      });
  };

  const startLevel = (idx: number) => {
    audioEngine.unlock();
    setSelectedLevel(idx);
    setRunKey((k) => k + 1);
    setScreen('PLAYING');
  };

  const submitResultToApi = useCallback(
    (summary: RunSummary, heroId: HeroId, coop: boolean) => {
      void gameApi
        .submitRunResult(playerIdRef.current, summary, heroId, coop)
        .then((res) => {
          setSave(res.profile.save);
          setUnlockedHats(res.profile.unlockedHats);
          setLeaderboard(res.leaderboard);
          setApiError(null);
        })
        .catch((err: unknown) => {
          setApiError(err instanceof Error ? err.message : 'Nie udało się zapisać wyniku w Web API.');
        });
    },
    []
  );

  const handleLevelComplete = useCallback(
    (summary: RunSummary) => {
      setLastSummary(summary);
      setSave((prev) => ({
        ...prev,
        decibels: prev.decibels + summary.decibelsEarned,
        highScore: Math.max(prev.highScore, summary.score),
        unlockedLevels: Math.min(LEVELS.length, Math.max(prev.unlockedLevels, summary.levelIndex + 2)),
      }));
      submitResultToApi(summary, save.selectedP1Hero, save.coopEnabled);
      setScreen(summary.isFinalLevel ? 'VICTORY' : 'LEVEL_CLEAR');
    },
    [save.selectedP1Hero, save.coopEnabled, submitResultToApi]
  );

  const handleGameOver = useCallback(
    (summary: RunSummary) => {
      setLastSummary(summary);
      setSave((prev) => ({
        ...prev,
        decibels: prev.decibels + Math.floor(summary.decibelsEarned * 0.5),
        highScore: Math.max(prev.highScore, summary.score),
      }));
      submitResultToApi(summary, save.selectedP1Hero, save.coopEnabled);
      setScreen('GAME_OVER');
    },
    [save.selectedP1Hero, save.coopEnabled, submitResultToApi]
  );

  const handleBuyHat = (hat: HatId, cost: number, slot: 1 | 2) => {
    setSave((prev) => ({
      ...prev,
      decibels: Math.max(0, prev.decibels - cost),
      p1Appearance: slot === 1 ? { ...prev.p1Appearance, hat } : prev.p1Appearance,
      p2Appearance: slot === 2 ? { ...prev.p2Appearance, hat } : prev.p2Appearance,
    }));
    setUnlockedHats((prev) => (prev.includes(hat) ? prev : [...prev, hat]));

    void gameApi
      .buyHat(playerIdRef.current, hat, slot)
      .then((profile) => {
        setSave(profile.save);
        setUnlockedHats(profile.unlockedHats);
        setApiError(null);
      })
      .catch((err: unknown) => {
        setApiError(err instanceof Error ? err.message : 'Błąd zakupu nakrycia głowy.');
      });
  };

  const handleUpdateAppearance = (slot: 1 | 2, next: HeroAppearance) => {
    setSave((prev) =>
      slot === 1 ? { ...prev, p1Appearance: next } : { ...prev, p2Appearance: next }
    );
    void gameApi
      .updateAppearance(playerIdRef.current, slot, next)
      .then((profile) => {
        setSave(profile.save);
        setApiError(null);
      })
      .catch((err: unknown) => {
        setApiError(err instanceof Error ? err.message : 'Błąd aktualizacji wyglądu.');
      });
  };

  const handleBuyUpgrade = (key: keyof AudioUpgrades, cost: number) => {
    setSave((prev) => ({
      ...prev,
      decibels: Math.max(0, prev.decibels - cost),
      upgrades: {
        ...prev.upgrades,
        [key]: prev.upgrades[key] + 1,
      },
    }));
    void gameApi
      .buyUpgrade(playerIdRef.current, key)
      .then((profile) => {
        setSave(profile.save);
        setApiError(null);
      })
      .catch((err: unknown) => {
        setApiError(err instanceof Error ? err.message : 'Błąd zakupu ulepszenia.');
      });
  };

  // =========================================================================
  // PLAYING SCREEN (3840x2160 4K Ultra Pixel Canvas)
  // =========================================================================
  if (screen === 'PLAYING') {
    return (
      <GameCanvas
        key={runKey}
        levelIndex={selectedLevel}
        p1Hero={save.selectedP1Hero}
        p2Hero={save.selectedP2Hero}
        coopEnabled={save.coopEnabled}
        p1Appearance={save.p1Appearance}
        p2Appearance={save.p2Appearance}
        upgrades={save.upgrades}
        onLevelComplete={handleLevelComplete}
        onGameOver={handleGameOver}
        onExitToMenu={() => {
          audioEngine.stopMusic();
          setScreen('TITLE_MENU');
        }}
        onRestartLevel={() => startLevel(selectedLevel)}
      />
    );
  }

  // =========================================================================
  // WARDROBE & AUDIO WORKSHOP SCREEN
  // =========================================================================
  if (screen === 'CUSTOMIZE') {
    return (
      <ShopAndWardrobe
        save={save}
        unlockedHats={unlockedHats}
        onBuyHat={handleBuyHat}
        onUpdateAppearance={handleUpdateAppearance}
        onBuyUpgrade={handleBuyUpgrade}
        onBack={() => setScreen('TITLE_MENU')}
      />
    );
  }

  // =========================================================================
  // LEVEL CLEAR / VICTORY / GAME OVER MODAL SCREEN
  // =========================================================================
  if ((screen === 'LEVEL_CLEAR' || screen === 'VICTORY' || screen === 'GAME_OVER') && lastSummary) {
    const isWin = screen !== 'GAME_OVER';
    return (
      <div className="min-h-screen bg-[#0d0b1a] flex items-center justify-center p-6">
        <div className="arcade-panel rounded-2xl max-w-xl w-full p-8 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-amber-500/15 text-amber-400 mb-4">
            <Trophy className="w-7 h-7" />
          </div>

          <h1 className="font-pixel text-3xl sm:text-4xl text-amber-300">
            {screen === 'VICTORY'
              ? 'WIELKI FINAŁ WYGRANY!'
              : isWin
              ? 'ETAP UKOŃCZONY!'
              : 'ORKIESTRA CIĘ ZAGŁUSZYŁA!'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {lastSummary.levelName} · Boss: {lastSummary.bossName}
          </p>

          <blockquote className="mt-5 px-4 py-3 rounded-lg bg-[#0d0b1a] border border-[#2e2752] text-sm italic text-amber-100">
            „{lastSummary.bossDefeatQuote}”
          </blockquote>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 text-center">
            <div className="bg-[#0d0b1a] border border-[#2c264f] rounded-lg p-3">
              <div className="text-xs text-slate-400">Wynik</div>
              <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                {lastSummary.score}
              </div>
            </div>
            <div className="bg-[#0d0b1a] border border-[#2c264f] rounded-lg p-3">
              <div className="text-xs text-slate-400">Decybele</div>
              <div className="font-mono-num text-lg font-bold text-amber-400 mt-0.5">
                +{isWin ? lastSummary.decibelsEarned : Math.floor(lastSummary.decibelsEarned * 0.5)} dB
              </div>
            </div>
            <div className="bg-[#0d0b1a] border border-[#2c264f] rounded-lg p-3">
              <div className="text-xs text-slate-400">Idealny rytm</div>
              <div className="font-mono-num text-lg font-bold text-emerald-400 mt-0.5">
                {lastSummary.perfectHits}
              </div>
            </div>
            <div className="bg-[#0d0b1a] border border-[#2c264f] rounded-lg p-3">
              <div className="text-xs text-slate-400">Maks. Combo</div>
              <div className="font-mono-num text-lg font-bold text-sky-400 mt-0.5">
                {lastSummary.maxCombo}x
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            {screen === 'LEVEL_CLEAR' && (
              <button
                onClick={() => startLevel(lastSummary.levelIndex + 1)}
                className="w-full sm:w-auto px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold arcade-btn cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                Następny poziom
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => startLevel(lastSummary.levelIndex)}
              className={`w-full sm:w-auto px-5 py-3 rounded-lg font-semibold arcade-btn cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                screen === 'LEVEL_CLEAR'
                  ? 'bg-[#251f47] hover:bg-[#322a5e] text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              Zagraj ponownie
            </button>
            <button
              onClick={() => setScreen('CUSTOMIZE')}
              className="w-full sm:w-auto px-5 py-3 rounded-lg bg-[#1d1838] hover:bg-[#2a2352] border border-[#3a3266] text-amber-200 font-semibold cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Wrench className="w-4 h-4" />
              Warsztat Audio
            </button>
            <button
              onClick={() => setScreen('TITLE_MENU')}
              className="w-full sm:w-auto px-4 py-3 text-sm text-slate-400 hover:text-white cursor-pointer whitespace-nowrap"
            >
              Menu główne
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // HERO & LEVEL SELECT SCREEN
  // =========================================================================
  if (screen === 'HERO_SELECT') {
    const isHimenCampaign = save.selectedP1Hero === 'himen';
    const campaignBosses = LEVELS.map(
      (lv) => BOSSES[isHimenCampaign ? lv.himenRouteBoss : lv.rivalRouteBoss]
    );

    return (
      <div className="min-h-screen bg-[#0d0b1a] text-[#f5f0e6] flex flex-col">
        <header className="border-b border-[#251f42] bg-[#131026] px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 sm:gap-6">
            <button
              onClick={() => setScreen('TITLE_MENU')}
              className="font-pixel text-lg sm:text-xl text-amber-300 hover:text-amber-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              HIMEN: Potęga Suzafonu
            </button>

            <div className="flex items-center gap-1 p-1 bg-[#0d0b1a] border border-[#2f2854] rounded-lg order-3 sm:order-2 w-full sm:w-auto">
              <button
                onClick={() => updateSettingsViaApi({ coopEnabled: false })}
                className={`flex-1 sm:flex-initial justify-center px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                  !save.coopEnabled ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                1 Gracz Solo
              </button>
              <button
                onClick={() => updateSettingsViaApi({ coopEnabled: true })}
                className={`flex-1 sm:flex-initial justify-center px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                  save.coopEnabled ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                2 Graczy Co-op
              </button>
            </div>

            <button
              onClick={() => startLevel(selectedLevel)}
              className="px-4 sm:px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold arcade-btn cursor-pointer inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 order-2 sm:order-3"
            >
              <Play className="w-4 h-4 fill-current" />
              Graj teraz
            </button>
          </div>
        </header>

        <main className="max-w-6xl w-full mx-auto px-6 py-8 space-y-10">
          {/* Hero Picker */}
          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
              <div>
                <h2 className="font-pixel text-2xl sm:text-3xl text-white">
                  Wybierz głównego muzyka {save.coopEnabled ? '(Gracz 1 i Gracz 2)' : ''}
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Każdy instrument ma inną broń, styl skoku i potężny atak Super. Wybór muzyka zmienia także bossów na końcu etapów!
                </p>
              </div>
              <button
                onClick={() => setScreen('CUSTOMIZE')}
                className="text-sm font-medium text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Personalizuj wygląd i sprzęt ({save.decibels} dB)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(Object.keys(HEROES) as HeroId[]).map((hid) => {
                const h = HEROES[hid];
                const isP1 = save.selectedP1Hero === hid;
                const isP2 = save.coopEnabled && save.selectedP2Hero === hid;

                return (
                  <div
                    key={hid}
                    className={`arcade-panel rounded-xl p-4 flex flex-col justify-between transition-colors ${
                      isP1 ? 'border-amber-400 bg-[#1c1738]' : isP2 ? 'border-sky-400 bg-[#151a36]' : ''
                    }`}
                  >
                    <div>
                      <div className="bg-[#0d0b1a] rounded-lg py-2 border border-[#29234a]">
                        <CharacterPreview
                          heroId={hid}
                          appearance={isP2 && !isP1 ? save.p2Appearance : save.p1Appearance}
                          width={126}
                          height={126}
                          scale={2.8}
                        />
                      </div>

                      <div className="mt-3">
                        <h3 className="font-pixel text-xl text-white">{h.name}</h3>
                        <div className="text-xs text-amber-400 font-medium">
                          {h.instrument} · {h.role}
                        </div>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">{h.tagline}</p>
                      </div>

                      <div className="mt-3 pt-3 border-t border-[#29234a] space-y-1.5 text-xs">
                        <div>
                          <span className="text-slate-400">Broń: </span>
                          <span className="text-white font-medium">{h.primaryName}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Super (100%): </span>
                          <span className="text-amber-300 font-semibold">{h.superName}</span>
                        </div>
                        <div className="text-slate-400 font-mono-num">
                          HP {h.baseHp} · Szybkość {Math.round(h.moveSpeed / 25)}/10
                          {h.doubleJump ? ' · 2x Skok' : ''}
                          {h.glide ? ' · Szybowanie' : ''}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => {
                          updateSettingsViaApi({ selectedP1Hero: hid });
                          audioEngine.playInstrumentBlast(h.projectileStyle, h.defaultPitch, 'PERFECT');
                        }}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          isP1
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-[#251f47] hover:bg-[#352c63] text-slate-200'
                        }`}
                      >
                        {isP1 ? 'Wybrano P1' : 'Wybierz P1'}
                      </button>

                      {save.coopEnabled && (
                        <button
                          onClick={() => {
                            updateSettingsViaApi({ selectedP2Hero: hid });
                            audioEngine.playInstrumentBlast(h.projectileStyle, h.defaultPitch, 'GOOD');
                          }}
                          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            isP2
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-[#1d2747] hover:bg-[#273561] text-sky-200'
                          }`}
                        >
                          {isP2 ? 'Wybrano P2' : 'Wybierz P2'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Dynamic Boss Route & Level Picker */}
          <section className="arcade-panel rounded-xl p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="font-pixel text-2xl text-amber-300">
                  {isHimenCampaign
                    ? 'Ścieżka Himena: Strażacy OSP i Bossowie (Wójki, Jan, Pani Dyrektor)'
                    : 'Ścieżka Rywala: Starcia z Komicznymi Wcieleniami Himena!'}
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  {isHimenCampaign
                    ? 'Grasz Himenem! Przebij się przez zastępy Strażaków OSP i pokonaj Wójków (folk), Kapelmajstra Jana (sakralna) oraz Panią Dyrektor (disco).'
                    : 'Wybrałeś innego muzyka niż Himen! Na końcu każdego etapu czeka na Ciebie sam Himen z białym suzafonem w nowej komicznej odsłonie!'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {LEVELS.map((lv, idx) => {
                const boss = campaignBosses[idx];
                const active = selectedLevel === idx;

                return (
                  <button
                    key={lv.index}
                    onClick={() => setSelectedLevel(idx)}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-[#211b42] border-amber-400'
                        : 'bg-[#110e24] border-[#2c254f] hover:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-400 font-mono-num">
                        <span>Etap {idx + 1}</span>
                        <span>{lv.bpm} BPM</span>
                      </div>
                      <h3 className="font-pixel text-xl text-white mt-1">{lv.name}</h3>
                      <p className="text-xs text-slate-400 mt-1">{lv.subtitle}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#29234a] flex items-center gap-3">
                      <div className="w-16 h-16 bg-[#0b0917] rounded-lg border border-[#2a234c] overflow-hidden shrink-0">
                        <BossPreview bossId={boss.id} width={64} height={64} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] text-rose-400 font-semibold">Boss etapu</div>
                        <div className="font-pixel text-base text-amber-300 truncate">{boss.name}</div>
                        <div className="text-xs text-slate-400 truncate">{boss.instrument}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => startLevel(selectedLevel)}
                className="px-7 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base arcade-btn cursor-pointer inline-flex items-center gap-2"
              >
                <Play className="w-5 h-5 fill-current" />
                Start: {LEVELS[selectedLevel].name}
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }

  // =========================================================================
  // TITLE MENU SCREEN (Main Focal Anchor + Retro Key Art + Web API Ranking)
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#0d0b1a] text-[#f5f0e6] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b border-[#251f42] bg-[#120f24]/95 px-4 sm:px-6 py-3.5 sm:py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 sm:gap-8">
          <span className="font-pixel text-lg sm:text-xl text-amber-400 whitespace-nowrap shrink-0">
            HIMEN: Potęga Suzafonu
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <button
              onClick={() => setScreen('HERO_SELECT')}
              className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Bohaterowie i Etapy
            </button>
            <button
              onClick={() => setScreen('CUSTOMIZE')}
              className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Garderoba i Sprzęt
            </button>
            <button
              onClick={toggleMute}
              className="hover:text-amber-300 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {muted ? 'Wyciszono' : 'Dźwięk Retro'}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleMute}
              aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
              className="md:hidden p-2 rounded-lg bg-[#1d1838] border border-[#352e5c] text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => startLevel(selectedLevel)}
              className="px-3.5 sm:px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold arcade-btn cursor-pointer whitespace-nowrap shrink-0"
            >
              Zagraj teraz
            </button>
          </div>
        </div>
      </header>

      {/* Hero Stage Showcase */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 flex flex-col justify-center gap-6 sm:gap-8">
        {apiError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-4 py-2.5 text-sm text-rose-200 flex items-center justify-between gap-4">
            <span>{apiError}</span>
            <button
              onClick={() => setApiError(null)}
              className="text-xs text-rose-300 hover:text-white underline cursor-pointer shrink-0"
            >
              Zamknij
            </button>
          </div>
        )}

        <div className="relative rounded-2xl overflow-hidden border-2 border-[#352e5c] bg-[#151129] shadow-2xl">
          <div className="relative min-h-[380px] sm:aspect-[16/8.2] w-full flex flex-col justify-end">
            {!bannerError ? (
              <img
                src={BANNER_SRC}
                alt="Rudowłosy Himen z wielkim białym suzafonem wysadzający falami dźwiękowymi armię muzyków dętych w stylu retro pixel art"
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="absolute inset-0 w-full h-full object-cover object-center pixel-canvas"
              />
            ) : (
              <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-indigo-950 via-purple-950 to-amber-950" />
            )}

            {/* Measured Contrast Scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0b1a] via-[#0d0b1a]/75 to-[#0d0b1a]/20" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0d0b1a]/92 via-[#0d0b1a]/50 to-transparent" />

            {/* Focal Title & Primary CTA */}
            <div className="relative z-10 p-5 sm:p-10 flex flex-col justify-end max-w-2xl">
              <div className="text-[11px] sm:text-sm font-medium text-amber-300 tracking-wide">
                Pixel Art 4K / Mobile HD · Sterowanie dotykowe i klawiatura · 1P Solo / 2P Co-op
              </div>
              <h1 className="font-pixel text-3xl sm:text-6xl text-white leading-[1.05] mt-2 text-balance">
                HIMEN: Potęga Suzafonu
              </h1>
              <p className="text-xs sm:text-base text-slate-200 mt-2.5 sm:mt-3 max-w-xl leading-relaxed">
                Wciel się w rudowłosego Himena z białym suzafonem, przebij się przez zastępy
                muzykujących Strażaków OSP i staw czoła Wójkom, Kapelmajstrowi Janowi oraz Pani
                Dyrektor — z dedykowanym folkowym, sakralnym i disco podkładem!
              </p>

              {/* Mode Switcher + Single Dominant Primary CTA */}
              <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
                <button
                  onClick={() => startLevel(selectedLevel)}
                  className="w-full sm:w-auto px-6 sm:px-7 py-3 sm:py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base arcade-btn cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Rozpocznij grę ({save.coopEnabled ? '2P Co-op' : '1P Solo'})
                </button>

                <button
                  onClick={() => setScreen('HERO_SELECT')}
                  className="flex-1 sm:flex-initial px-4 sm:px-5 py-3 sm:py-3.5 rounded-lg bg-[#1d1838]/95 hover:bg-[#2a2352] border border-[#453b7a] text-white font-semibold text-xs sm:text-sm cursor-pointer whitespace-nowrap text-center"
                >
                  Wybierz muzyka i etap
                </button>

                <button
                  onClick={() => setScreen('CUSTOMIZE')}
                  className="flex-1 sm:flex-initial px-4 sm:px-5 py-3 sm:py-3.5 rounded-lg bg-[#1d1838]/95 hover:bg-[#2a2352] border border-[#453b7a] text-amber-200 font-semibold text-xs sm:text-sm cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  Garderoba i Sprzęt
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Clean 3-Column Feature & Quick-Setup Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="arcade-panel rounded-xl p-5">
            <h2 className="font-pixel text-xl text-amber-300">Rytm i Wysokość Dźwięku</h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Uderzaj atakiem w punkt na dolnym pasku rytmu, aby uzyskać mnożnik <strong className="text-amber-300">IDEALNIE!</strong>.
              Zmieniaj wysokość dźwięku (<strong className="text-amber-300">NISKI / ŚREDNI / WYSOKI</strong>), by łamać hełmy Strażaków OSP, zestrzeliwać balony remizy i trafiać w słaby ton bossa.
            </p>
          </div>

          <div className="arcade-panel rounded-xl p-5">
            <h2 className="font-pixel text-xl text-amber-300">Lokalny Co-op i Dwie Ścieżki</h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Grajcie razem na jednej klawiaturze i odpalajcie bonusowe <strong className="text-pink-400">DUETY</strong>!
              Wybierz Himena przeciwko Wójkom, Kapelmajstrowi Janowi i Pani Dyrektor albo innego muzyka przeciw komicznym wcieleniom Himena.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => updateSettingsViaApi({ coopEnabled: false })}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  !save.coopEnabled ? 'bg-amber-500 text-slate-950' : 'bg-[#221d40] text-slate-300'
                }`}
              >
                1 Gracz
              </button>
              <button
                onClick={() => updateSettingsViaApi({ coopEnabled: true })}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  save.coopEnabled ? 'bg-sky-400 text-slate-950' : 'bg-[#221d40] text-slate-300'
                }`}
              >
                2 Graczy Co-op
              </button>
            </div>
          </div>

          <div className="arcade-panel rounded-xl p-5 flex flex-col justify-between">
            <div>
              <h2 className="font-pixel text-xl text-amber-300">Profil Web API i Sterowanie</h2>
              <div className="mt-2 flex items-center gap-3 text-sm font-mono-num text-slate-200">
                <span>{loadingProfile ? 'Ładowanie...' : `Rekord: ${save.highScore} pkt`}</span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-400">{save.decibels} dB</span>
              </div>
              <div className="mt-3 text-xs text-slate-400 space-y-1 font-mono-num">
                <div>P1: A/D ruch · W skok · F/Spacja atak · G/Shift SUPER · Q/E/R ton</div>
                <div>P2: ←/→ ruch · ↑ skok · K atak · L SUPER · I/O/P ton</div>
              </div>
            </div>
          </div>
        </div>

        {/* Server-Backed Leaderboard Table (Web API) */}
        <section className="arcade-panel rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <div>
              <h2 className="font-pixel text-2xl text-amber-300">Tabela Wyników Orkiestry</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Wyniki synchronizowane przez serwer Web API · /api/leaderboard
              </p>
            </div>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">
              Brak zapisanych wyników. Rozegraj pierwszy etap, aby trafić na szczyt tabeli!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#2b244d] text-xs text-slate-400">
                    <th className="py-2 pr-4 font-medium">#</th>
                    <th className="py-2 pr-4 font-medium">Muzyk</th>
                    <th className="py-2 pr-4 font-medium">Etap i Boss</th>
                    <th className="py-2 pr-4 font-medium">Tryb</th>
                    <th className="py-2 pr-4 font-medium text-right">Idealny rytm</th>
                    <th className="py-2 font-medium text-right">Wynik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#221d3d]">
                  {leaderboard.slice(0, 8).map((row, idx) => (
                    <tr key={row.id} className="text-slate-200">
                      <td className="py-2.5 pr-4 font-mono-num text-amber-400 font-bold">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 pr-4 font-pixel text-base text-white">
                        {HEROES[row.heroId]?.name ?? row.playerName}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-300">
                        {row.levelName} · {row.bossName}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-400">
                        {row.coop ? '2P Co-op' : '1P Solo'}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono-num text-emerald-400">
                        {row.perfectHits}
                      </td>
                      <td className="py-2.5 text-right font-mono-num font-bold text-amber-300">
                        {row.score} pkt
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[#251f42] bg-[#100d1f] px-4 sm:px-6 py-4 text-center text-xs text-slate-400">
        Copyright © Daniel Mróz
      </footer>
    </div>
  );
}
