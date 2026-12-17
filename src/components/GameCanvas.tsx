import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, LogOut } from 'lucide-react';
import { audioEngine } from '../game/audio';
import { CANVAS_H, CANVAS_W, GameEngine } from '../game/engine';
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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
    engineRef.current = engine;
    engine.start();

    return () => {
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

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
  };

  const handleTogglePause = () => {
    engineRef.current?.togglePause();
  };

  const targetPitchInfo = hud ? PITCH_LABELS[hud.targetPitch] : PITCH_LABELS.mid;
  // Compute converging beat indicator positions (0 = center exact beat!)
  const beatPhase = hud?.beatPhase ?? 0;
  const distToBeat = Math.min(beatPhase, 1 - beatPhase);
  const onBeatGlow = distToBeat < 0.16;

  return (
    <div className="min-h-screen bg-[#090712] text-[#f5f0e6] flex flex-col items-center justify-between p-3 sm:p-4 select-none">
      {/* Top Unobtrusive Arcade HUD */}
      <div className="w-full max-w-[1100px] flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[#251f42]">
        {/* Players Status */}
        <div className="flex flex-wrap items-center gap-4">
          {hud?.players.map((p) => {
            const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
            const enPct = Math.max(0, Math.min(100, (p.energy / p.maxEnergy) * 100));
            const superReady = p.energy >= 99.5;
            const pitchInfo = PITCH_LABELS[p.pitch];

            return (
              <div
                key={p.slot}
                className="flex items-center gap-3 bg-[#151129] border border-[#2f2854] rounded-lg px-3 py-2"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className={p.slot === 1 ? 'font-bold text-amber-400' : 'font-bold text-sky-400'}>
                      P{p.slot}
                    </span>
                    <span className="font-pixel text-sm text-white">{p.heroName}</span>
                    <span className="text-slate-500">·</span>
                    <span
                      className="font-mono-num font-bold text-[11px]"
                      style={{ color: pitchInfo.color }}
                    >
                      TON: {pitchInfo.short}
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
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="w-28 sm:w-32">
                      <div className="flex justify-between text-[10px] font-mono-num text-slate-300 mb-0.5">
                        <span>HP</span>
                        <span>
                          {p.alive ? `${Math.ceil(p.hp)}/${p.maxHp}` : `BIS za ${p.respawnTimer}s`}
                        </span>
                      </div>
                      <div className="h-2 bg-[#251f42] rounded-xs overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 transition-all duration-100"
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="w-28 sm:w-32">
                      <div className="flex justify-between text-[10px] font-mono-num text-slate-300 mb-0.5">
                        <span>
                          {superReady
                            ? p.heroId === 'himen'
                              ? 'FARFOLENIE GOTOWE!'
                              : 'SUPER GOTOWY!'
                            : 'ENERGIA'}
                        </span>
                        <span>{Math.floor(p.energy)}%</span>
                      </div>
                      <div className="h-2 bg-[#251f42] rounded-xs overflow-hidden">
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
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-slate-400">
              Etap {(hud?.levelIndex ?? levelIndex) + 1} · {hud?.levelName ?? ''}
            </div>
            <div className="font-mono-num text-sm font-bold text-white flex items-center justify-end gap-3">
              <span>{hud?.score ?? 0} pkt</span>
              <span className="text-slate-600">/</span>
              <span className="text-amber-400">+{hud?.decibelsEarned ?? 0} dB</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleToggleMute}
              aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
              className="p-2 rounded-lg bg-[#191533] hover:bg-[#26204a] border border-[#312a59] text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={handleTogglePause}
              aria-label={hud?.paused ? 'Wznów' : 'Pauza'}
              className="p-2 rounded-lg bg-[#191533] hover:bg-[#26204a] border border-[#312a59] text-slate-200 cursor-pointer"
            >
              {hud?.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main 16:9 Pixel Canvas Container */}
      <div className="relative w-full max-w-[1100px] my-2 aspect-video bg-black border-2 border-[#352e5c] rounded-lg overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="pixel-canvas w-full h-full block"
        />

        {/* Boss HP Overlay (clean top-center inside canvas when boss is active) */}
        {hud?.boss && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[min(520px,90%)] bg-[#0f0c1f]/90 border-2 border-rose-500/80 rounded-lg px-4 py-2 pointer-events-none">
            <div className="flex items-center justify-between text-xs mb-1">
              <div className="flex items-center gap-2">
                <span className="font-pixel text-base text-amber-300">{hud.boss.name}</span>
                <span className="text-slate-400 hidden sm:inline">· {hud.boss.title}</span>
              </div>
              <span
                className="font-mono-num font-bold text-xs"
                style={{ color: PITCH_LABELS[hud.boss.weakPitch].color }}
              >
                Słaby ton: {PITCH_LABELS[hud.boss.weakPitch].short}
              </span>
            </div>
            <div className="h-3 bg-[#241c3d] rounded-xs overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-600 to-amber-400 transition-all duration-100"
                style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Boss Entrance Warning Banner */}
        {hud?.bossWarning && hud.boss && (
          <div className="absolute inset-x-0 top-1/3 flex flex-col items-center justify-center bg-[#090712]/80 py-4 border-y-2 border-amber-400 pointer-events-none">
            <div className="font-pixel text-xs tracking-widest text-rose-400">UWAGA! NADCHODZI BOSS!</div>
            <div className="font-pixel text-3xl sm:text-4xl text-amber-300 mt-1">{hud.boss.name}</div>
            <div className="text-xs text-slate-300 mt-1">{hud.boss.title}</div>
          </div>
        )}

        {/* Pause Menu Overlay */}
        {hud?.paused && (
          <div className="absolute inset-0 bg-[#090712]/82 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="arcade-panel rounded-xl p-6 w-full max-w-sm text-center">
              <h2 className="font-pixel text-3xl text-amber-300">Pauza</h2>
              <p className="text-sm text-slate-400 mt-1">Chwila na złapanie oddechu do suzafonu.</p>
              <div className="mt-6 flex flex-col gap-2.5">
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

      {/* Bottom Live Rhythm & Pitch Bar + Crisp Controls Reference */}
      <div className="w-full max-w-[1100px] flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
        {/* Live Beat Synchronizer Bar */}
        <div className="flex items-center gap-4 bg-[#141029] border border-[#2f2854] rounded-lg px-4 py-2 w-full sm:w-auto sm:min-w-[420px]">
          <div className="shrink-0">
            <div className="text-[11px] text-slate-400">Rytm ({hud?.bpm ?? 120} BPM)</div>
            <div
              className="font-pixel text-sm font-bold"
              style={{ color: targetPitchInfo.color }}
            >
              Nuta: {targetPitchInfo.short}
            </div>
          </div>

          <div className="relative flex-1 h-8 bg-[#0b0917] border border-[#2a234c] rounded overflow-hidden">
            {/* Musical staff lines */}
            <div className="absolute inset-x-0 top-1/4 h-px bg-white/10" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
            <div className="absolute inset-x-0 top-3/4 h-px bg-white/10" />

            {/* Center Sweet Spot */}
            <div
              className={`absolute left-1/2 top-0 bottom-0 w-9 -translate-x-1/2 border-x-2 transition-colors ${
                onBeatGlow
                  ? 'bg-amber-400/35 border-amber-300'
                  : 'bg-amber-500/12 border-amber-500/40'
              }`}
            />

            {/* Converging Left & Right Beat Bars */}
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

        {/* Concise Controls Legend */}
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
      </div>
    </div>
  );
}
