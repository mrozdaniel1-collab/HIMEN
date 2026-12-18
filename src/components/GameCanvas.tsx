import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  Gamepad2,
  LogOut,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../game/audio';
import { GameEngine, WORLD_H, WORLD_W } from '../game/engine';
import {
  AudioUpgrades,
  HeroAppearance,
  HeroId,
  HudSnapshot,
  PITCH_LABELS,
  RunSummary,
} from '../game/types';

interface GameCanvasProps {
  levelIndex: number;
  p1Hero: HeroId;
  p2Hero: HeroId;
  coopEnabled: boolean;
  p1Appearance: HeroAppearance;
  p2Appearance: HeroAppearance;
  upgrades: AudioUpgrades;
  onLevelComplete: (summary: RunSummary) => void;
  onGameOver: (summary: RunSummary) => void;
  onExitToMenu: () => void;
  onRestartLevel: () => void;
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    window.innerWidth < 1024
  );
}

function computeAdaptiveScale(): number {
  if (typeof window === 'undefined') return 2;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  // Full 4K (3840x2160) on desktop monitors
  if (w >= 1024 && h >= 620) return 4;
  // Crisp Full HD (1920x1080) on tablets & high-DPI smartphones
  if (w >= 640 || (dpr >= 2 && Math.max(w, h) >= 660)) return 2;
  // Native-matched 1440x810 or 960x540 for ultra-smooth 60 FPS on compact phones
  return dpr >= 1.5 ? 1.5 : 1;
}

export function GameCanvas({
  levelIndex,
  p1Hero,
  p2Hero,
  coopEnabled,
  p1Appearance,
  p2Appearance,
  upgrades,
  onLevelComplete,
  onGameOver,
  onExitToMenu,
  onRestartLevel,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [muted, setMuted] = useState(audioEngine.isMuted());
  const [showTouchControls, setShowTouchControls] = useState<boolean>(detectTouchDevice);
  const [isCompactLandscape, setIsCompactLandscape] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth > window.innerHeight && window.innerHeight < 520
  );
  const [activeButtons, setActiveButtons] = useState<Record<string, boolean>>({});

  const initialScale = computeAdaptiveScale();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scale = computeAdaptiveScale();
    canvas.width = Math.round(WORLD_W * scale);
    canvas.height = Math.round(WORLD_H * scale);

    const engine = new GameEngine(canvas, {
      levelIndex,
      p1Hero,
      p2Hero,
      coopEnabled,
      p1Appearance,
      p2Appearance,
      upgrades,
      onHudUpdate: (snap) => setHud(snap),
      onLevelComplete,
      onGameOver,
    });
    engine.setResolutionScale(scale);
    engineRef.current = engine;
    engine.start();

    const handleResize = () => {
      const nextScale = computeAdaptiveScale();
      engine.setResolutionScale(nextScale);
      setIsCompactLandscape(window.innerWidth > window.innerHeight && window.innerHeight < 520);
    };

    const handleBlur = () => {
      engine.clearVirtualKeys();
      setActiveButtons({});
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.removeEventListener('blur', handleBlur);
      engine.destroy();
      engineRef.current = null;
    };
  }, [
    levelIndex,
    p1Hero,
    p2Hero,
    coopEnabled,
    p1Appearance,
    p2Appearance,
    upgrades,
    onLevelComplete,
    onGameOver,
  ]);

  const setVirtualInput = useCallback((code: string, pressed: boolean) => {
    engineRef.current?.setVirtualKey(code, pressed);
    setActiveButtons((prev) => {
      if (Boolean(prev[code]) === pressed) return prev;
      return { ...prev, [code]: pressed };
    });
  }, []);

  const dpadPointerIdRef = useRef<number | null>(null);

  const updateDpadFromClientX = useCallback(
    (el: HTMLElement, clientX: number) => {
      const rect = el.getBoundingClientRect();
      const mid = rect.left + rect.width / 2;
      const goLeft = clientX < mid;
      setVirtualInput('KeyA', goLeft);
      setVirtualInput('KeyD', !goLeft);
    },
    [setVirtualInput]
  );

  const bindDpadPad = useCallback(
    () => ({
      onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        dpadPointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
        updateDpadFromClientX(e.currentTarget, e.clientX);
      },
      onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
        if (dpadPointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        updateDpadFromClientX(e.currentTarget, e.clientX);
      },
      onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
        if (dpadPointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        dpadPointerIdRef.current = null;
        setVirtualInput('KeyA', false);
        setVirtualInput('KeyD', false);
      },
      onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => {
        if (dpadPointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        dpadPointerIdRef.current = null;
        setVirtualInput('KeyA', false);
        setVirtualInput('KeyD', false);
      },
      onLostPointerCapture: () => {
        dpadPointerIdRef.current = null;
        setVirtualInput('KeyA', false);
        setVirtualInput('KeyD', false);
      },
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    }),
    [setVirtualInput, updateDpadFromClientX]
  );

  const bindTouchButton = useCallback(
    (code: string) => ({
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic events
        }
        setVirtualInput(code, true);
      },
      onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        setVirtualInput(code, false);
      },
      onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        setVirtualInput(code, false);
      },
      onLostPointerCapture: () => {
        setVirtualInput(code, false);
      },
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    }),
    [setVirtualInput]
  );

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
  };

  const handleTogglePause = () => {
    engineRef.current?.togglePause();
  };

  const targetPitchInfo = hud ? PITCH_LABELS[hud.targetPitch] : PITCH_LABELS.mid;
  const beatPhase = hud?.beatPhase ?? 0;
  const distToBeat = Math.min(beatPhase, 1 - beatPhase);
  const onBeatGlow = distToBeat < 0.16;

  const p1Hud = hud?.players[0];
  const p1SuperReady = (p1Hud?.energy ?? 0) >= 99.5;
  const p1PitchInfo = p1Hud ? PITCH_LABELS[p1Hud.pitch] : PITCH_LABELS.low;
  const superLabel = p1Hud?.heroId === 'himen' ? 'FARFOLENIE' : 'SUPER';

  return (
    <div
      className={`min-h-[100dvh] bg-[#090712] text-[#f5f0e6] flex flex-col items-center justify-between select-none touch-pad ${
        isCompactLandscape ? 'h-[100dvh] overflow-hidden p-1.5' : 'p-2 sm:p-4'
      }`}
    >
      {/* Top Unobtrusive Arcade HUD */}
      <div
        className={`w-full max-w-[1100px] flex flex-wrap items-center justify-between gap-2 border-b border-[#251f42] ${
          isCompactLandscape ? 'pb-1' : 'pb-2'
        }`}
      >
        {/* Players Status */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {hud?.players.map((p) => {
            const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
            const enPct = Math.max(0, Math.min(100, (p.energy / p.maxEnergy) * 100));
            const superReady = p.energy >= 99.5;
            const pitchInfo = PITCH_LABELS[p.pitch];

            return (
              <div
                key={p.slot}
                className={`flex items-center gap-2 bg-[#151129] border border-[#2f2854] rounded-lg ${
                  isCompactLandscape ? 'px-2 py-1' : 'px-2.5 py-1.5 sm:px-3 sm:py-2'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] sm:text-xs">
                    <span className={p.slot === 1 ? 'font-bold text-amber-400' : 'font-bold text-sky-400'}>
                      P{p.slot}
                    </span>
                    <span className="font-pixel text-xs sm:text-sm text-white truncate max-w-[84px] sm:max-w-none">
                      {p.heroName}
                    </span>
                    <span className="text-slate-500">·</span>
                    <span
                      className="font-mono-num font-bold text-[10px] sm:text-[11px]"
                      style={{ color: pitchInfo.color }}
                    >
                      {pitchInfo.short}
                    </span>
                    {p.combo >= 2 && (
                      <>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono-num text-amber-300 font-bold">{p.combo}x</span>
                      </>
                    )}
                    {p.patologTimer > 0 && (
                      <>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono-num text-orange-300 font-bold">
                          PATOLOG {p.patologTimer.toFixed(1)}s
                        </span>
                      </>
                    )}
                  </div>

                  {/* HP & Energy bars */}
                  <div className="mt-1 flex items-center gap-2">
                    <div className="w-20 sm:w-32">
                      <div className="flex justify-between text-[9px] sm:text-[10px] font-mono-num text-slate-300 mb-0.5">
                        <span>HP</span>
                        <span>
                          {p.alive ? `${Math.ceil(p.hp)}/${p.maxHp}` : `BIS ${p.respawnTimer}s`}
                        </span>
                      </div>
                      <div className="h-1.5 sm:h-2 bg-[#251f42] rounded-xs overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 transition-all duration-100"
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="w-20 sm:w-32">
                      <div className="flex justify-between text-[9px] sm:text-[10px] font-mono-num text-slate-300 mb-0.5">
                        <span className="truncate">
                          {superReady
                            ? p.heroId === 'himen'
                              ? 'FARFOLENIE!'
                              : 'SUPER!'
                            : 'ENERGIA'}
                        </span>
                        <span>{Math.floor(p.energy)}%</span>
                      </div>
                      <div className="h-1.5 sm:h-2 bg-[#251f42] rounded-xs overflow-hidden">
                        <div
                          className={`h-full transition-all duration-100 ${
                            superReady ? 'bg-amber-300' : 'bg-sky-400'
                          }`}
                          style={{ width: `${enPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Level, Score, Decibels & Controls */}
        <div className="flex items-center gap-2 sm:gap-4 ml-auto">
          <div className="text-right">
            <div className="text-[10px] sm:text-xs text-slate-400 hidden sm:block">
              Etap {(hud?.levelIndex ?? levelIndex) + 1} · {hud?.levelName ?? ''}
            </div>
            <div className="font-mono-num text-xs sm:text-sm font-bold text-white flex items-center justify-end gap-1.5 sm:gap-3">
              <span>{hud?.score ?? 0} pkt</span>
              <span className="text-slate-600">/</span>
              <span className="text-amber-400">+{hud?.decibelsEarned ?? 0} dB</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowTouchControls((v) => !v)}
              aria-label="Przełącz przyciski dotykowe"
              title={showTouchControls ? 'Ukryj przyciski dotykowe' : 'Pokaż przyciski dotykowe'}
              className={`p-1.5 sm:p-2 rounded-lg border cursor-pointer transition-colors ${
                showTouchControls
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[#191533] hover:bg-[#26204a] border-[#312a59] text-slate-300'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleToggleMute}
              aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
              className="p-1.5 sm:p-2 rounded-lg bg-[#191533] hover:bg-[#26204a] border border-[#312a59] text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={handleTogglePause}
              aria-label={hud?.paused ? 'Wznów' : 'Pauza'}
              className="p-1.5 sm:p-2 rounded-lg bg-[#191533] hover:bg-[#26204a] border border-[#312a59] text-slate-200 cursor-pointer"
            >
              {hud?.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main 16:9 Adaptive Pixel Canvas Container */}
      <div
        className={`relative w-full max-w-[1100px] aspect-video bg-black border-2 border-[#352e5c] rounded-lg overflow-hidden shadow-2xl ${
          isCompactLandscape ? 'flex-1 min-h-0 max-h-[calc(100dvh-74px)] w-auto my-1' : 'my-1.5 sm:my-2'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={Math.round(WORLD_W * initialScale)}
          height={Math.round(WORLD_H * initialScale)}
          className="pixel-canvas w-full h-full block"
        />

        {/* Boss HP Overlay */}
        {hud?.boss && (
          <div className="absolute top-2 sm:top-3 left-1/2 -translate-x-1/2 w-[min(520px,92%)] bg-[#0f0c1f]/90 border-2 border-rose-500/80 rounded-lg px-3 py-1.5 sm:px-4 sm:py-2 pointer-events-none">
            <div className="flex items-center justify-between text-[11px] sm:text-xs mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-pixel text-sm sm:text-base text-amber-300 truncate">{hud.boss.name}</span>
                <span className="text-slate-400 hidden md:inline truncate">· {hud.boss.title}</span>
              </div>
              <span
                className="font-mono-num font-bold text-[11px] sm:text-xs shrink-0 ml-2"
                style={{ color: PITCH_LABELS[hud.boss.weakPitch].color }}
              >
                Słaby ton: {PITCH_LABELS[hud.boss.weakPitch].short}
              </span>
            </div>
            <div className="h-2 sm:h-3 bg-[#241c3d] rounded-xs overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-600 to-amber-400 transition-all duration-100"
                style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Boss Entrance Warning Banner */}
        {hud?.bossWarning && hud.boss && (
          <div className="absolute inset-x-0 top-1/3 flex flex-col items-center justify-center bg-[#090712]/80 py-3 sm:py-4 border-y-2 border-amber-400 pointer-events-none">
            <div className="font-pixel text-[10px] sm:text-xs tracking-widest text-rose-400">
              UWAGA! NADCHODZI BOSS!
            </div>
            <div className="font-pixel text-2xl sm:text-4xl text-amber-300 mt-0.5 text-center px-4">
              {hud.boss.name}
            </div>
            <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5 text-center px-4">
              {hud.boss.title}
            </div>
          </div>
        )}

        {/* Landscape Phone Overlay Controls (large ergonomic thumb corners over stage!) */}
        {showTouchControls && isCompactLandscape && !hud?.paused && (
          <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between pointer-events-none">
            {/* Left Overlay Cluster: Pitch + Big Slide D-Pad */}
            <div className="flex flex-col gap-2 pointer-events-auto">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  {...bindTouchButton('KeyQ')}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold backdrop-blur-xs touch-pad ${
                    activeButtons.KeyQ
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-[#120e24]/80 border-[#4b427d] text-slate-100'
                  }`}
                >
                  TON −
                </button>
                <button
                  type="button"
                  {...bindTouchButton('KeyR')}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold backdrop-blur-xs touch-pad ${
                    activeButtons.KeyR
                      ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                      : 'bg-[#120e24]/80 border-emerald-500/60 text-emerald-300'
                  }`}
                >
                  STRÓJ
                </button>
                <button
                  type="button"
                  {...bindTouchButton('KeyE')}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold backdrop-blur-xs touch-pad ${
                    activeButtons.KeyE
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-[#120e24]/80 border-[#4b427d] text-slate-100'
                  }`}
                >
                  TON +
                </button>
              </div>
              <div
                {...bindDpadPad()}
                className="flex items-center gap-2 touch-pad"
                role="group"
                aria-label="Kierunek ruchu"
              >
                <div
                  className={`w-[88px] h-[72px] rounded-2xl border-2 flex items-center justify-center backdrop-blur-xs transition-transform ${
                    activeButtons.KeyA
                      ? 'bg-amber-400/90 border-amber-200 text-slate-950 scale-95'
                      : 'bg-[#151129]/75 border-[#4b427d] text-white'
                  }`}
                >
                  <ArrowLeft className="w-9 h-9" />
                </div>
                <div
                  className={`w-[88px] h-[72px] rounded-2xl border-2 flex items-center justify-center backdrop-blur-xs transition-transform ${
                    activeButtons.KeyD
                      ? 'bg-amber-400/90 border-amber-200 text-slate-950 scale-95'
                      : 'bg-[#151129]/75 border-[#4b427d] text-white'
                  }`}
                >
                  <ArrowRight className="w-9 h-9" />
                </div>
              </div>
            </div>

            {/* Right Overlay Cluster: Super bar stacked above huge Attack & Jump pads */}
            <div className="flex flex-col items-end gap-2 pointer-events-auto">
              <button
                type="button"
                aria-label={superLabel}
                {...bindTouchButton('KeyG')}
                className={`w-[184px] h-11 rounded-xl border-2 flex items-center justify-center gap-1.5 backdrop-blur-xs touch-pad ${
                  p1SuperReady
                    ? activeButtons.KeyG
                      ? 'bg-amber-300 border-white text-slate-950 scale-95'
                      : 'bg-gradient-to-r from-amber-400 to-orange-500 border-amber-200 text-slate-950 shadow-lg shadow-amber-500/35'
                    : 'bg-[#151129]/75 border-[#383063] text-slate-300'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span className="font-pixel text-xs tracking-wide">
                  {p1SuperReady ? `${superLabel}!` : `${superLabel} ${Math.floor(p1Hud?.energy ?? 0)}%`}
                </span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Atak dźwiękowy"
                  {...bindTouchButton('KeyF')}
                  className={`w-[88px] h-[76px] rounded-2xl border-2 flex flex-col items-center justify-center backdrop-blur-xs touch-pad ${
                    activeButtons.KeyF
                      ? 'bg-amber-300 border-white text-slate-950 scale-95'
                      : 'bg-amber-500/88 border-amber-200 text-slate-950'
                  }`}
                >
                  <Music className="w-7 h-7" />
                  <span className="font-pixel text-xs leading-none mt-1">ATAK</span>
                </button>
                <button
                  type="button"
                  aria-label="Skok"
                  {...bindTouchButton('KeyW')}
                  className={`w-[88px] h-[76px] rounded-2xl border-2 flex flex-col items-center justify-center backdrop-blur-xs touch-pad ${
                    activeButtons.KeyW
                      ? 'bg-sky-300 border-white text-slate-950 scale-95'
                      : 'bg-sky-400/88 border-sky-200 text-slate-950'
                  }`}
                >
                  <ArrowUp className="w-7 h-7" />
                  <span className="font-pixel text-xs leading-none mt-1">SKOK</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pause Menu Overlay */}
        {hud?.paused && (
          <div className="absolute inset-0 bg-[#090712]/82 backdrop-blur-[2px] flex items-center justify-center p-4 z-20">
            <div className="arcade-panel rounded-xl p-5 sm:p-6 w-full max-w-sm text-center">
              <h2 className="font-pixel text-2xl sm:text-3xl text-amber-300">Pauza</h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Chwila na złapanie oddechu do suzafonu.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  onClick={handleTogglePause}
                  className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold arcade-btn cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  Wznów grę
                </button>
                <button
                  onClick={onRestartLevel}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#251f47] hover:bg-[#322a5e] text-white font-medium arcade-btn cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restartuj poziom
                </button>
                <button
                  onClick={onExitToMenu}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#1a1633] hover:bg-rose-950/80 text-rose-300 font-medium border border-[#352e5c] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Wróć do menu
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Live Rhythm & Pitch Bar + Desktop Controls Reference */}
      <div className="w-full max-w-[1100px] flex flex-col sm:flex-row items-center justify-between gap-2 pt-0.5">
        {/* Live Beat Synchronizer Bar */}
        <div
          className={`flex items-center gap-3 bg-[#141029] border border-[#2f2854] rounded-lg px-3 w-full sm:w-auto sm:min-w-[420px] ${
            isCompactLandscape ? 'py-1' : 'py-1.5 sm:py-2'
          }`}
        >
          <div className="shrink-0">
            <div className="text-[10px] sm:text-[11px] text-slate-400">
              Rytm ({hud?.bpm ?? 120} BPM)
            </div>
            <div
              className="font-pixel text-xs sm:text-sm font-bold leading-tight"
              style={{ color: targetPitchInfo.color }}
            >
              Nuta: {targetPitchInfo.short}
            </div>
          </div>

          <div className="relative flex-1 h-7 sm:h-8 bg-[#0b0917] border border-[#2a234c] rounded overflow-hidden">
            <div className="absolute inset-x-0 top-1/4 h-px bg-white/10" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
            <div className="absolute inset-x-0 top-3/4 h-px bg-white/10" />

            <div
              className={`absolute left-1/2 top-0 bottom-0 w-9 -translate-x-1/2 border-x-2 transition-colors ${
                onBeatGlow
                  ? 'bg-amber-400/35 border-amber-300'
                  : 'bg-amber-500/12 border-amber-500/40'
              }`}
            />

            <div
              className="absolute top-1 bottom-1 w-2 rounded-xs"
              style={{
                left: `${(1 - beatPhase) * 50}%`,
                backgroundColor: targetPitchInfo.color,
                transform: 'translateX(-50%)',
              }}
            />
            <div
              className="absolute top-1 bottom-1 w-2 rounded-xs"
              style={{
                left: `${50 + beatPhase * 50}%`,
                backgroundColor: targetPitchInfo.color,
                transform: 'translateX(-50%)',
              }}
            />
          </div>
        </div>

        {/* Desktop Keyboard Legend (hidden when touch controls are shown on phones) */}
        {!showTouchControls && (
          <div className="text-xs text-slate-400 flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-1 font-mono-num">
            <span>
              <strong className="text-amber-300">P1:</strong> A/D ruch · W skok · F/Spacja atak · G/Shift SUPER · Q/E/R ton
            </span>
            {coopEnabled && (
              <span>
                <strong className="text-sky-300">P2:</strong> ←/→ ruch · ↑ skok · K atak · L SUPER · I/O/P ton
              </span>
            )}
          </div>
        )}
      </div>

      {/* Dedicated Portrait / Tablet Mobile Arcade Gamepad Deck (XL Thumb Ergonomics) */}
      {showTouchControls && !isCompactLandscape && (
        <div className="w-full max-w-[1100px] mt-2 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#251f42] space-y-3 touch-pad">
          {/* Row 1: Pitch Controls (Left) + Full-Width Super / Farfolenie Button (Right) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                {...bindTouchButton('KeyQ')}
                className={`h-12 rounded-xl border-2 text-xs font-bold touch-pad ${
                  activeButtons.KeyQ
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-[#191533] border-[#3a3266] text-slate-100'
                }`}
              >
                TON −
              </button>
              <button
                type="button"
                {...bindTouchButton('KeyR')}
                className={`h-12 rounded-xl border-2 text-xs font-bold touch-pad ${
                  activeButtons.KeyR
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                    : 'bg-[#14262b] border-emerald-500/60 text-emerald-300'
                }`}
              >
                STRÓJ
              </button>
              <button
                type="button"
                {...bindTouchButton('KeyE')}
                className={`h-12 rounded-xl border-2 text-xs font-bold touch-pad ${
                  activeButtons.KeyE
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-[#191533] border-[#3a3266] text-slate-100'
                }`}
              >
                TON +
              </button>
            </div>

            <button
              type="button"
              aria-label={superLabel}
              {...bindTouchButton('KeyG')}
              className={`h-12 rounded-xl border-2 flex items-center justify-center gap-2 arcade-btn touch-pad ${
                p1SuperReady
                  ? activeButtons.KeyG
                    ? 'bg-amber-300 border-white text-slate-950 translate-y-0.5'
                    : 'bg-gradient-to-r from-amber-400 to-orange-500 border-amber-200 text-slate-950 shadow-lg shadow-amber-500/30'
                  : 'bg-[#17132c] border-[#312954] text-slate-300'
              }`}
            >
              <Zap className="w-5 h-5" />
              <span className="font-pixel text-sm tracking-wide">
                {p1SuperReady ? `${superLabel}!!` : `${superLabel} (${Math.floor(p1Hud?.energy ?? 0)}%)`}
              </span>
            </button>
          </div>

          {/* Row 2: Giant Full-Width Left/Right D-Pad + Huge Attack & Jump Thumb Pads */}
          <div className="grid grid-cols-2 gap-3">
            {/* Left Half: Giant Slide-Capable Movement Pads */}
            <div
              {...bindDpadPad()}
              className="grid grid-cols-2 gap-2.5 touch-pad"
              role="group"
              aria-label="Kierunek ruchu"
            >
              <div
                className={`h-24 sm:h-24 rounded-2xl border-2 flex flex-col items-center justify-center arcade-btn transition-transform ${
                  activeButtons.KeyA
                    ? 'bg-amber-400 border-amber-100 text-slate-950 translate-y-0.5'
                    : 'bg-[#1c1738] border-[#4b4082] text-white'
                }`}
              >
                <ArrowLeft className="w-10 h-10" />
                <span className="font-pixel text-xs mt-0.5">LEWO</span>
              </div>
              <div
                className={`h-24 sm:h-24 rounded-2xl border-2 flex flex-col items-center justify-center arcade-btn transition-transform ${
                  activeButtons.KeyD
                    ? 'bg-amber-400 border-amber-100 text-slate-950 translate-y-0.5'
                    : 'bg-[#1c1738] border-[#4b4082] text-white'
                }`}
              >
                <ArrowRight className="w-10 h-10" />
                <span className="font-pixel text-xs mt-0.5">PRAWO</span>
              </div>
            </div>

            {/* Right Half: Giant Attack & Jump Action Pads */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-label="Atak falą dźwiękową"
                {...bindTouchButton('KeyF')}
                className={`h-24 sm:h-24 rounded-2xl border-2 flex flex-col items-center justify-center arcade-btn touch-pad ${
                  activeButtons.KeyF
                    ? 'bg-amber-300 border-white text-slate-950 translate-y-0.5'
                    : 'bg-amber-500 border-amber-200 text-slate-950'
                }`}
              >
                <Music className="w-9 h-9" />
                <span className="font-pixel text-sm leading-none mt-1">ATAK</span>
              </button>

              <button
                type="button"
                aria-label="Skok"
                {...bindTouchButton('KeyW')}
                className={`h-24 sm:h-24 rounded-2xl border-2 flex flex-col items-center justify-center arcade-btn touch-pad ${
                  activeButtons.KeyW
                    ? 'bg-sky-300 border-white text-slate-950 translate-y-0.5'
                    : 'bg-sky-400 border-sky-200 text-slate-950'
                }`}
              >
                <ArrowUp className="w-9 h-9" />
                <span className="font-pixel text-sm leading-none mt-1">SKOK</span>
              </button>
            </div>
          </div>

          {/* Current Pitch Readout Hint */}
          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <span>Aktywny ton:</span>
            <span className="font-pixel text-sm font-bold" style={{ color: p1PitchInfo.color }}>
              {p1PitchInfo.full}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
