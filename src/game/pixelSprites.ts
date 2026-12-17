import {
  BossId,
  BRASS_PALETTES,
  EnemyKind,
  HatId,
  HeroAppearance,
  HeroId,
  OUTFIT_PALETTES,
  PitchLevel,
  PITCH_LABELS,
} from './types';

export type ProjectileStyle =
  | 'bass_cone'
  | 'trumpet_burst'
  | 'trombone_slide'
  | 'piccolo_spiral'
  | 'enemy_note'
  | 'boss_orb'
  | 'super_wave'
  | 'fire_breath'
  | 'vomit_wave'
  | 'sacral_note'
  | 'sing_wave'
  | 'budget_cut';

// Ultra-HD 4K pixel helper: snaps to 0.25 world units (= exact 1px on 3840x2160 4x-denser canvas!)
function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  scale: number
): void {
  ctx.fillStyle = color;
  const rx = Math.round(x * scale * 4) / 4;
  const ry = Math.round(y * scale * 4) / 4;
  const rw = Math.max(0.25, Math.round(w * scale * 4) / 4);
  const rh = Math.max(0.25, Math.round(h * scale * 4) / 4);
  ctx.fillRect(rx, ry, rw, rh);
}

// Crisp Hi-Bit 4K outlined pixel block
function pxOut(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  scale: number,
  outline = '#090712'
): void {
  px(ctx, x - 0.35, y - 0.35, w + 0.7, h + 0.7, outline, scale);
  px(ctx, x, y, w, h, fill, scale);
}

function drawHat(ctx: CanvasRenderingContext2D, hat: HatId, s: number, beatPulse: number): void {
  const bob = beatPulse > 0.7 ? -0.5 : 0;
  switch (hat) {
    case 'none':
      return;
    case 'cap':
      pxOut(ctx, -5, -13.5 + bob, 11, 3.5, '#dc2626', s);
      px(ctx, -4, -13 + bob, 9, 1.5, '#ef4444', s);
      pxOut(ctx, 2, -11 + bob, 7.5, 2, '#991b1b', s);
      px(ctx, -2.5, -12.5 + bob, 4, 1.5, '#fef08a', s);
      px(ctx, -0.5, -14 + bob, 1.5, 1, '#fef08a', s);
      break;
    case 'viking':
      pxOut(ctx, -6, -13.5 + bob, 12, 4.5, '#94a3b8', s);
      px(ctx, -5, -13 + bob, 10, 1.5, '#cbd5e1', s);
      px(ctx, -6, -10.5 + bob, 12, 1.5, '#475569', s);
      px(ctx, -4, -10.5 + bob, 1, 1, '#facc15', s);
      px(ctx, 0, -10.5 + bob, 1, 1, '#facc15', s);
      px(ctx, 4, -10.5 + bob, 1, 1, '#facc15', s);
      pxOut(ctx, -9.5, -16 + bob, 2.5, 2, '#ffffff', s);
      pxOut(ctx, -8.5, -14 + bob, 2.5, 2.5, '#e2e8f0', s);
      pxOut(ctx, 7, -16 + bob, 2.5, 2, '#ffffff', s);
      pxOut(ctx, 6, -14 + bob, 2.5, 2.5, '#e2e8f0', s);
      break;
    case 'crown':
      pxOut(ctx, -5.5, -14 + bob, 11, 4, '#d97706', s);
      px(ctx, -5, -13.5 + bob, 10, 2, '#f59e0b', s);
      pxOut(ctx, -5.5, -16.5 + bob, 2, 2.5, '#fde047', s);
      pxOut(ctx, -1, -17.5 + bob, 2, 3.5, '#fde047', s);
      pxOut(ctx, 3.5, -16.5 + bob, 2, 2.5, '#fde047', s);
      px(ctx, -3.5, -12.5 + bob, 1.5, 1.5, '#38bdf8', s);
      px(ctx, -0.75, -13 + bob, 1.5, 2, '#ef4444', s);
      px(ctx, 2, -12.5 + bob, 1.5, 1.5, '#22c55e', s);
      break;
    case 'afro':
      pxOut(ctx, -8.5, -18 + bob, 17, 8, '#312e81', s);
      px(ctx, -7, -19.5 + bob, 14, 3, '#4338ca', s);
      px(ctx, -6, -17 + bob, 3, 2, '#ec4899', s);
      px(ctx, -1, -18.5 + bob, 2.5, 2, '#facc15', s);
      px(ctx, 2.5, -17 + bob, 3, 2, '#22d3ee', s);
      px(ctx, 4.5, -13.5 + bob, 2, 2, '#a855f7', s);
      px(ctx, -4, -13 + bob, 2, 1.5, '#4ade80', s);
      break;
    case 'tophat':
      pxOut(ctx, -7.5, -11.5 + bob, 15, 2, '#1e1b4b', s);
      pxOut(ctx, -5, -19 + bob, 10, 7.5, '#0f172a', s);
      px(ctx, -4, -18.5 + bob, 2.5, 6.5, '#334155', s);
      px(ctx, -5, -13.5 + bob, 10, 2, '#dc2626', s);
      px(ctx, -1.5, -13.5 + bob, 3, 2, '#facc15', s);
      break;
    case 'hardhat':
      pxOut(ctx, -6.5, -14.5 + bob, 13, 4.5, '#eab308', s);
      pxOut(ctx, -8, -11 + bob, 16, 2, '#ca8a04', s);
      px(ctx, -2, -15.5 + bob, 4, 4.5, '#facc15', s);
      px(ctx, -1, -15 + bob, 2, 3.5, '#fef9c3', s);
      break;
  }
}

export function drawHeroPixelSprite(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  bottomY: number,
  heroId: HeroId,
  appearance: HeroAppearance,
  opts: {
    facing: 1 | -1;
    scale: number;
    walkPhase: number;
    blowing: number;
    hurtFlash: boolean;
    beatPulse: number;
    superFlash?: boolean;
    slotBadge?: 'P1' | 'P2';
  }
): void {
  const s = opts.scale;
  const outfit = OUTFIT_PALETTES[appearance.outfit];
  const brass = BRASS_PALETTES[appearance.brassFinish];
  const bounce = Math.sin(opts.walkPhase * 2) * 0.75 + (opts.beatPulse > 0.78 ? -0.85 : 0);
  const legA = Math.sin(opts.walkPhase) * 2;
  const legB = -legA;

  ctx.save();
  ctx.translate(Math.round(centerX * 4) / 4, Math.round(bottomY * 4) / 4);
  ctx.scale(opts.facing, 1);

  const skin = opts.hurtFlash ? '#fecaca' : '#fdba74';
  const skinLight = opts.hurtFlash ? '#ffffff' : '#fed7aa';
  const skinDark = opts.hurtFlash ? '#f87171' : '#ea8c49';

  // Super Ready subtle pixel aura ring (zero expensive shadowBlur!)
  if (opts.superFlash) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-14 * s, -36 * s, 28 * s, 36 * s);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.fillRect(Math.round(-9 * s), Math.round(-1 * s), Math.round(18 * s), Math.round(3 * s));

  // Detailed Boots with cuffs & soles
  pxOut(ctx, -5.5 + legA * 0.6, -6, 4.5, 5.5, '#451a03', s);
  px(ctx, -5 + legA * 0.6, -5.5, 3.5, 1.5, '#78350f', s);
  px(ctx, -5.5 + legA * 0.6, -1.5, 4.5, 1, '#1c1917', s);

  pxOut(ctx, 1 + legB * 0.6, -6, 4.5, 5.5, '#3b1502', s);
  px(ctx, 1.5 + legB * 0.6, -5.5, 3.5, 1.5, '#6b2c0a', s);
  px(ctx, 1 + legB * 0.6, -1.5, 4.5, 1, '#0c0a09', s);

  if (heroId === 'himen') {
    pxOut(ctx, -7, -15.5 + bounce, 14, 9.5, skin, s);
    px(ctx, -6, -14.5 + bounce, 5, 3.5, skinLight, s);
    px(ctx, 1, -14.5 + bounce, 5, 3.5, skinLight, s);
    px(ctx, -5, -11 + bounce, 10, 1.5, skinDark, s);
    pxOut(ctx, -7.5, -9 + bounce, 15, 3.5, outfit.secondary, s);
    px(ctx, -6.5, -8.5 + bounce, 13, 1, outfit.primary, s);
    px(ctx, -2, -9 + bounce, 4, 2.5, '#facc15', s);
    px(ctx, -6.5, -14.5 + bounce, 13, 2, outfit.primary, s);
    px(ctx, -1, -14.5 + bounce, 2, 6, outfit.primary, s);
    pxOut(ctx, -2, -14 + bounce, 4, 4, outfit.accent, s);
    px(ctx, -1, -13 + bounce, 2, 2, '#fef08a', s);

    pxOut(ctx, -9.5, -14.5 + bounce, 3, 6.5, skinDark, s);
    px(ctx, -9, -14 + bounce, 1.5, 3, skin, s);
    pxOut(ctx, -9.5, -11 + bounce, 3, 2.5, '#64748b', s);
    px(ctx, -8.5, -10.2 + bounce, 1, 1, '#e2e8f0', s);

    pxOut(ctx, 6.5, -14.5 + bounce, 3, 6.5, skin, s);
    px(ctx, 7, -14 + bounce, 1.5, 3, skinLight, s);
    pxOut(ctx, 6.5, -11 + bounce, 3, 2.5, '#64748b', s);
    px(ctx, 7.5, -10.2 + bounce, 1, 1, '#e2e8f0', s);

    // Ginger-red heroic hair + fiery beard
    pxOut(ctx, -5, -22.5 + bounce, 10, 7, skin, s);
    px(ctx, -4, -21.5 + bounce, 7, 3, skinLight, s);
    pxOut(ctx, -6.5, -25 + bounce, 13, 4.5, '#c2410c', s);
    px(ctx, -6, -24.5 + bounce, 12, 3, '#ea580c', s);
    px(ctx, -5, -24.5 + bounce, 9, 1.5, '#f97316', s);
    px(ctx, -3, -24.5 + bounce, 5, 0.8, '#fb923c', s);
    pxOut(ctx, -7.5, -21.5 + bounce, 3, 5.5, '#c2410c', s);
    px(ctx, -7, -21 + bounce, 2, 4.5, '#ea580c', s);
    px(ctx, -4, -17 + bounce, 7.5, 2, '#c2410c', s);
    px(ctx, -3, -16.5 + bounce, 5.5, 1.2, '#ea580c', s);
    px(ctx, -6, -21.5 + bounce, 11.5, 1.8, outfit.accent, s);
    px(ctx, 0.5, -20.5 + bounce, 2.5, 1, '#9a3412', s);
    px(ctx, 3.5, -20.5 + bounce, 2, 1, '#9a3412', s);
    px(ctx, 0.5, -19.5 + bounce, 2, 2, '#ffffff', s);
    px(ctx, 1.5, -19.5 + bounce, 1, 2, '#0f172a', s);
    px(ctx, 3.5, -19.5 + bounce, 1.8, 2, '#ffffff', s);
    px(ctx, 4.3, -19.5 + bounce, 1, 2, '#0f172a', s);
    if (opts.blowing > 0.1) {
      pxOut(ctx, 2.5, -17.5 + bounce, 4, 3, '#fb7185', s);
      px(ctx, 3.5, -17 + bounce, 1.5, 1, '#fecdd3', s);
    }

    // GIANT WHITE SOUSAPHONE with golden valves!
    pxOut(ctx, -11.5, -19.5 + bounce, 4.5, 12.5, brass.dark, s);
    px(ctx, -10.5, -19 + bounce, 3, 11.5, brass.main, s);
    px(ctx, -10, -18 + bounce, 1, 9.5, brass.light, s);
    pxOut(ctx, -9.5, -8.5 + bounce, 16, 3.5, brass.main, s);
    px(ctx, -8.5, -8 + bounce, 14, 1.2, brass.light, s);
    px(ctx, -8.5, -6 + bounce, 14, 1, brass.dark, s);
    pxOut(ctx, 1.5, -13.5 + bounce, 4.5, 5, '#eab308', s);
    px(ctx, 2, -13 + bounce, 1, 4, '#fef08a', s);
    px(ctx, 3.5, -13 + bounce, 1, 4, '#fef08a', s);
    px(ctx, 5, -13 + bounce, 0.8, 4, '#a16207', s);
    pxOut(ctx, 4, -17.5 + bounce, 5.5, 1.8, '#facc15', s);
    px(ctx, 4.5, -17.2 + bounce, 4.5, 0.7, '#fef9c3', s);
    const bellKick = opts.blowing * 2.2;
    pxOut(ctx, -9.5, -29.5 + bounce, 6.5, 11.5, brass.main, s);
    px(ctx, -8.5, -29 + bounce, 2, 10.5, brass.light, s);
    pxOut(ctx, -5.5 + bellKick, -33.5 + bounce, 10.5, 12.5, brass.main, s);
    px(ctx, -4.5 + bellKick, -32.5 + bounce, 5, 3, brass.light, s);
    px(ctx, -4.5 + bellKick, -23.5 + bounce, 8, 2, brass.dark, s);
    pxOut(ctx, 2 + bellKick, -35 + bounce, 5.5, 15.5, brass.light, s);
    px(ctx, 3 + bellKick, -34 + bounce, 1, 13.5, '#cbd5e1', s);
    px(ctx, 4.2 + bellKick, -32.5 + bounce, 3, 10.5, '#1e293b', s);
    px(ctx, 5.2 + bellKick, -30.5 + bounce, 1.8, 6.5, '#090712', s);

    ctx.translate(0, Math.round((-11.5 + bounce) * s * 4) / 4);
    drawHat(ctx, appearance.hat, s, opts.beatPulse);
  } else if (heroId === 'rysiek') {
    pxOut(ctx, -8.5, -14.5 + bounce, 3.5, 7.5, outfit.secondary, s);
    px(ctx, -8, -14 + bounce, 1.5, 6.5, outfit.primary, s);
    pxOut(ctx, -5.5, -15.5 + bounce, 11, 9.5, outfit.primary, s);
    px(ctx, -5.5, -15.5 + bounce, 2.5, 2, '#facc15', s);
    px(ctx, 3, -15.5 + bounce, 2.5, 2, '#facc15', s);
    px(ctx, -2.5, -14 + bounce, 5, 1, outfit.accent, s);
    px(ctx, -2.5, -11.5 + bounce, 5, 1, outfit.accent, s);
    px(ctx, -2.5, -9 + bounce, 5, 1, outfit.accent, s);
    pxOut(ctx, -4.5, -22.5 + bounce, 9.5, 7, skin, s);
    px(ctx, -3.5, -21.5 + bounce, 6.5, 3, skinLight, s);
    pxOut(ctx, -5.5, -25 + bounce, 11, 3.5, '#7c2d12', s);
    px(ctx, -4, -26 + bounce, 2.5, 1.5, '#9a3412', s);
    px(ctx, 0, -26.5 + bounce, 3, 2, '#9a3412', s);
    px(ctx, 1, -19.5 + bounce, 2, 2, '#ffffff', s);
    px(ctx, 2, -19.5 + bounce, 1, 2, '#0f172a', s);
    if (opts.blowing > 0.1) {
      pxOut(ctx, 2, -17.5 + bounce, 3.8, 2.8, '#fb7185', s);
    }
    const kick = opts.blowing * 2;
    pxOut(ctx, 4, -17.5 + bounce, 10.5 + kick, 2.2, brass.main, s);
    px(ctx, 4.5, -17.2 + bounce, 9.5 + kick, 0.8, brass.light, s);
    pxOut(ctx, 7, -15.5 + bounce, 4.5, 2.5, brass.dark, s);
    px(ctx, 7.5, -18.5 + bounce, 0.8, 1.5, brass.light, s);
    px(ctx, 9, -18.5 + bounce, 0.8, 1.5, brass.light, s);
    px(ctx, 10.5, -18.5 + bounce, 0.8, 1.5, brass.light, s);
    pxOut(ctx, 13.5 + kick, -19.5 + bounce, 4, 6.5, brass.light, s);
    px(ctx, 15.5 + kick, -18.5 + bounce, 2, 4.5, '#1e293b', s);

    ctx.translate(0, Math.round((-11.5 + bounce) * s * 4) / 4);
    drawHat(ctx, appearance.hat, s, opts.beatPulse);
  } else if (heroId === 'zbyszek') {
    pxOut(ctx, -6, -16.5 + bounce, 12, 10.5, outfit.primary, s);
    px(ctx, -5, -15.5 + bounce, 10, 4, outfit.secondary, s);
    px(ctx, -4, -16.5 + bounce, 2, 10.5, outfit.accent, s);
    px(ctx, 2, -16.5 + bounce, 2, 10.5, outfit.accent, s);
    px(ctx, -3.5, -11.5 + bounce, 1, 1, '#fef08a', s);
    px(ctx, 2.5, -11.5 + bounce, 1, 1, '#fef08a', s);
    pxOut(ctx, -5, -23.5 + bounce, 10, 7, skin, s);
    pxOut(ctx, -5.5, -25.5 + bounce, 11, 3, '#475569', s);
    px(ctx, -4, -25 + bounce, 8, 1, '#64748b', s);
    px(ctx, 1, -20.5 + bounce, 2, 2, '#ffffff', s);
    px(ctx, 2, -20.5 + bounce, 1, 2, '#0f172a', s);
    pxOut(ctx, -0.5, -17.5 + bounce, 6.5, 2.2, '#334155', s);
    px(ctx, 0.5, -17.2 + bounce, 4.5, 0.8, '#64748b', s);
    if (opts.blowing > 0.1) {
      pxOut(ctx, 3, -18.5 + bounce, 3, 2.8, '#fb7185', s);
    }
    const slideExt = Math.round(opts.blowing * 8.5);
    pxOut(ctx, -8, -19 + bounce, 2.5, 3, brass.dark, s);
    pxOut(ctx, -6.5, -18.5 + bounce, 13.5, 2, brass.dark, s);
    pxOut(ctx, 4, -18.5 + bounce, 12.5 + slideExt, 1.8, brass.light, s);
    pxOut(ctx, 4, -15.5 + bounce, 12.5 + slideExt, 1.8, brass.main, s);
    pxOut(ctx, 15.5 + slideExt, -18.5 + bounce, 2, 5, brass.light, s);
    pxOut(ctx, 5.5, -22.5 + bounce, 5.5, 5.5, brass.main, s);
    px(ctx, 9, -21.5 + bounce, 2, 3.5, '#1e293b', s);

    ctx.translate(0, Math.round((-12.5 + bounce) * s * 4) / 4);
    drawHat(ctx, appearance.hat, s, opts.beatPulse);
  } else {
    pxOut(ctx, -9.5, -20.5 + bounce, 4.5, 6.5, '#e11d48', s);
    px(ctx, -8.5, -19.5 + bounce, 2.5, 4.5, '#fb7185', s);
    pxOut(ctx, -5.5, -14.5 + bounce, 11, 8.5, outfit.primary, s);
    pxOut(ctx, -6.5, -9.5 + bounce, 13, 3.5, outfit.accent, s);
    px(ctx, -4, -14.5 + bounce, 8, 2, '#f43f5e', s);
    pxOut(ctx, -4.5, -21.5 + bounce, 9.5, 7, skin, s);
    px(ctx, -3.5, -20.5 + bounce, 6.5, 3, skinLight, s);
    pxOut(ctx, -5.5, -24 + bounce, 11, 3.5, '#be123c', s);
    px(ctx, -4, -23.5 + bounce, 8, 1.5, '#f43f5e', s);
    px(ctx, -3.5, -22 + bounce, 2, 1.5, '#fde047', s);
    px(ctx, 1, -18.5 + bounce, 2, 2, '#ffffff', s);
    px(ctx, 2, -18.5 + bounce, 1, 2, '#0f172a', s);
    if (opts.blowing > 0.1) {
      pxOut(ctx, 2, -16.5 + bounce, 3, 2.2, '#fb7185', s);
    }
    const kick = opts.blowing * 1.8;
    pxOut(ctx, 3, -17.5 + bounce, 13.5 + kick, 2, brass.light, s);
    px(ctx, 4, -17.2 + bounce, 11.5 + kick, 0.7, '#ffffff', s);
    for (let k = 0; k < 4; k++) {
      px(ctx, 5.5 + k * 2.2, -18.2 + bounce, 1, 1, '#334155', s);
    }
    pxOut(ctx, 14.5 + kick, -18.5 + bounce, 2, 4, brass.main, s);

    ctx.translate(0, Math.round((-10.5 + bounce) * s * 4) / 4);
    drawHat(ctx, appearance.hat, s, opts.beatPulse);
  }

  ctx.restore();

  if (opts.slotBadge) {
    ctx.save();
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090712';
    ctx.fillText(opts.slotBadge, Math.round(centerX) + 1, Math.round(bottomY - 37 * s) + 1);
    ctx.fillStyle = opts.slotBadge === 'P1' ? '#fbbf24' : '#38bdf8';
    ctx.fillText(opts.slotBadge, Math.round(centerX), Math.round(bottomY - 37 * s));
    ctx.restore();
  }
}

// =========================================================================
// ALL 5 ENEMIES MODELED ON STRAŻACY OSP (Polish Volunteer Firefighters!)
// =========================================================================
export function drawEnemyPixelSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  bottomY: number,
  kind: EnemyKind,
  opts: {
    facing: 1 | -1;
    walkPhase: number;
    hurtFlash: boolean;
    beatPulse: number;
    spinAngle?: number;
  }
): void {
  const s = 2.4;
  const bounce = Math.sin(opts.walkPhase * 2) * 0.9;
  ctx.save();
  ctx.translate(Math.round(x * 4) / 4, Math.round(bottomY * 4) / 4);
  if (opts.spinAngle) {
    ctx.translate(0, -14 * s);
    ctx.rotate(opts.spinAngle);
    ctx.translate(0, 14 * s);
  }
  ctx.scale(opts.facing, 1);

  const skin = opts.hurtFlash ? '#ffffff' : '#fed7aa';

  if (kind === 'clarinet_runner') {
    // Druh OSP-Klarnecista: dark NOMEX jacket + hi-vis yellow/silver reflective bands + RED OSP helmet!
    pxOut(ctx, -4, -5, 3, 5, '#0f172a', s);
    px(ctx, -4, -2.5, 3, 1, '#facc15', s); // leg reflective band
    pxOut(ctx, 1, -5, 3, 5, '#0f172a', s);
    px(ctx, 1, -2.5, 3, 1, '#facc15', s);
    // Dark navy/black OSP fire jacket with hi-vis reflective stripes!
    pxOut(ctx, -5.5, -13.5 + bounce, 11, 8.5, '#1e293b', s);
    px(ctx, -5.5, -10.5 + bounce, 11, 1.2, '#facc15', s); // yellow reflective stripe
    px(ctx, -5.5, -9.3 + bounce, 11, 0.8, '#e2e8f0', s);  // silver reflective core
    px(ctx, -5.5, -7 + bounce, 11, 1.2, '#facc15', s);
    px(ctx, -1, -13 + bounce, 2, 2, '#ef4444', s); // OSP chest emblem
    // Head + RED OSP Firefighter Helmet with neck flap!
    pxOut(ctx, -4, -19.5 + bounce, 8, 6, skin, s);
    px(ctx, 1, -17.5 + bounce, 2, 2, '#ffffff', s);
    px(ctx, 2, -17.5 + bounce, 1, 2, '#0f172a', s);
    pxOut(ctx, -6, -24 + bounce, 12, 4.5, '#dc2626', s); // red helmet dome
    px(ctx, -4, -24.5 + bounce, 7, 1.5, '#ef4444', s);
    pxOut(ctx, -7, -20.5 + bounce, 3, 3, '#0f172a', s); // neck protector flap
    px(ctx, -5.5, -21 + bounce, 11, 1, '#facc15', s); // helmet stripe
    px(ctx, 3.5, -20.5 + bounce, 3, 1.2, '#38bdf8', s); // clear visor
    // Clarinet
    pxOut(ctx, 4, -15 + bounce, 10, 2, '#0f172a', s);
    px(ctx, 6.5, -15 + bounce, 1, 1, '#e2e8f0', s);
    px(ctx, 9, -15 + bounce, 1, 1, '#e2e8f0', s);
    pxOut(ctx, 13, -16 + bounce, 2, 4, '#0f172a', s);
  } else if (kind === 'flute_jumper') {
    // Skoczek OSP-Flecista: black NOMEX + hi-vis lime/yellow bands + white/red rescue helmet!
    pxOut(ctx, -4, -5, 3, 5, '#1e293b', s);
    pxOut(ctx, 1, -5, 3, 5, '#1e293b', s);
    pxOut(ctx, -4.5, -12.5 + bounce, 9, 7.5, '#0f172a', s);
    px(ctx, -4.5, -9.5 + bounce, 9, 1.5, '#bef264', s);
    px(ctx, -4.5, -7 + bounce, 9, 1.2, '#e2e8f0', s);
    pxOut(ctx, -4, -18.5 + bounce, 8, 6, skin, s);
    px(ctx, 1, -16.5 + bounce, 2, 2, '#ffffff', s);
    px(ctx, 2, -16.5 + bounce, 1, 2, '#0f172a', s);
    // White-and-red OSP firefighter helmet with golden visor down
    pxOut(ctx, -5.5, -22.5 + bounce, 11, 4.5, '#f8fafc', s);
    px(ctx, -5.5, -20 + bounce, 11, 1.2, '#ef4444', s);
    px(ctx, 2, -19 + bounce, 3.5, 2, '#facc15', s); // visor
    pxOut(ctx, 3, -14.5 + bounce, 10.5, 2, '#e2e8f0', s);
    px(ctx, 4, -14.2 + bounce, 8.5, 0.8, '#ffffff', s);
  } else if (kind === 'tuba_tank') {
    // Naczelnik OSP-Tubista: heavy armored NOMEX + GOLD commander helmet with side flashlight + huge tuba!
    const ts = s * 1.2;
    pxOut(ctx, -6, -6, 5, 6, '#0f172a', ts);
    px(ctx, -6, -3, 5, 1.2, '#facc15', ts);
    pxOut(ctx, 1, -6, 5, 6, '#0f172a', ts);
    px(ctx, 1, -3, 5, 1.2, '#facc15', ts);
    pxOut(ctx, -8, -16 + bounce, 16, 10, '#1e293b', ts);
    px(ctx, -8, -12.5 + bounce, 16, 1.5, '#facc15', ts);
    px(ctx, -8, -11 + bounce, 16, 1, '#f8fafc', ts);
    px(ctx, -8, -8 + bounce, 16, 1.5, '#facc15', ts);
    pxOut(ctx, -5, -22 + bounce, 10, 6, skin, ts);
    // Gold/Red OSP Commander Helmet + helmet flashlight!
    pxOut(ctx, -6.5, -27 + bounce, 13, 5, '#eab308', ts);
    px(ctx, -5.5, -26 + bounce, 11, 1.5, '#fef08a', ts);
    px(ctx, -6.5, -23.5 + bounce, 13, 1.2, '#dc2626', ts);
    pxOut(ctx, 4, -25.5 + bounce, 3.5, 1.8, '#38bdf8', ts); // helmet lamp
    // Huge brass tuba shield
    pxOut(ctx, 3, -20 + bounce, 8, 12, '#ca8a04', ts);
    px(ctx, 4, -19 + bounce, 2, 10, '#fef08a', ts);
    pxOut(ctx, 5, -25.5 + bounce, 7.5, 7.5, '#facc15', ts);
    px(ctx, 8, -24.5 + bounce, 3.5, 5.5, '#451a03', ts);
  } else if (kind === 'oboe_sniper') {
    // Strażak OSP-Wężyk: Ceremonial Navy OSP uniform + silver lanyard + OSP Rogatywka cap + hose-nozzle oboe!
    pxOut(ctx, -4, -5, 3, 5, '#172554', s);
    pxOut(ctx, 1, -5, 3, 5, '#172554', s);
    pxOut(ctx, -5, -13 + bounce, 10, 8, '#1e3a8a', s);
    px(ctx, -4.5, -12.5 + bounce, 3, 5, '#e2e8f0', s); // white/silver ceremonial OSP lanyard!
    px(ctx, -1, -12 + bounce, 2, 6, '#facc15', s); // brass buttons
    pxOut(ctx, -4, -19 + bounce, 8, 6, skin, s);
    px(ctx, 1, -17 + bounce, 2, 2, '#0f172a', s);
    // Classic Polish OSP Rogatywka cap!
    pxOut(ctx, -6, -22 + bounce, 12, 3, '#1e3a8a', s);
    px(ctx, -6, -20.5 + bounce, 12, 1, '#dc2626', s); // red piping
    px(ctx, 2, -19.5 + bounce, 5, 1.2, '#090712', s); // glossy black visor
    px(ctx, -1, -22 + bounce, 2, 1.5, '#e2e8f0', s); // silver OSP badge
    // Long Fire-Hose Nozzle Oboe!
    pxOut(ctx, 4, -15 + bounce, 14, 2.2, '#dc2626', s);
    px(ctx, 8, -15 + bounce, 6, 0.8, '#e2e8f0', s);
    pxOut(ctx, 17, -16.5 + bounce, 3, 5, '#facc15', s);
  } else {
    // Strażak OSP-Sygnałówka: hanging from a big RED OSP balloon!
    const floatY = Math.sin(opts.walkPhase * 1.4) * 3;
    pxOut(ctx, -8, -35 + floatY, 16, 12, '#dc2626', s);
    px(ctx, -6, -37 + floatY, 12, 3, '#ef4444', s);
    px(ctx, -8, -30 + floatY, 16, 2.5, '#f8fafc', s); // white OSP stripe across balloon!
    px(ctx, -5, -34 + floatY, 3.5, 2.5, '#fca5a5', s);
    px(ctx, -1, -23 + floatY, 2, 1.5, '#991b1b', s);
    px(ctx, 0, -21.5 + floatY, 1, 5.5, '#e2e8f0', s);
    pxOut(ctx, -4, -17 + floatY, 8, 6, skin, s);
    pxOut(ctx, -5, -20.5 + floatY, 10, 3.5, '#dc2626', s); // OSP red helmet
    px(ctx, -5, -18.5 + floatY, 10, 1, '#facc15', s);
    px(ctx, 1, -15.5 + floatY, 2, 2, '#0f172a', s);
    pxOut(ctx, -5, -11 + floatY, 10, 7, '#1e293b', s);
    px(ctx, -5, -8 + floatY, 10, 1.5, '#facc15', s);
    pxOut(ctx, -3, -4 + floatY, 2.5, 4, '#0f172a', s);
    pxOut(ctx, 1, -4 + floatY, 2.5, 4, '#0f172a', s);
    pxOut(ctx, 4, -15 + floatY, 9, 2, '#facc15', s);
    pxOut(ctx, 12, -17 + floatY, 3, 6, '#fef08a', s);
  }

  ctx.restore();
}

// =========================================================================
// ALL 6 BOSSES: WÓJKI (Trio!), Kapelmajster JAN, PANI DYREKTOR + 3 Himens!
// =========================================================================
export function drawBossPixelSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  bottomY: number,
  bossId: BossId,
  opts: {
    facing: 1 | -1;
    animTime: number;
    hurtFlash: boolean;
    attacking: boolean;
    phase: 1 | 2;
    beatPulse: number;
    superStage?: 'none' | 'charge' | 'active';
  }
): void {
  const s = 3.8;
  const bounce = Math.sin(opts.animTime * 6) * 1.1 + (opts.beatPulse > 0.75 ? -1.1 : 0);
  const atkKick = opts.attacking ? 2.4 : 0;
  const superStage = opts.superStage ?? 'none';

  ctx.save();
  ctx.translate(Math.round(x * 4) / 4, Math.round(bottomY * 4) / 4);
  ctx.scale(opts.facing, 1);

  const skin = opts.hurtFlash ? '#ffffff' : '#fdba74';
  const skinLight = opts.hurtFlash ? '#ffffff' : '#fed7aa';

  // Phase 2 crisp rage aura frame (fast 4K rendering without slow blur!)
  if (opts.phase === 2) {
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-18 * s, -39 * s, 36 * s, 39 * s);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(Math.round(-16 * s), Math.round(-2 * s), Math.round(32 * s), Math.round(4 * s));

  if (bossId === 'wojki') {
    // =====================================================================
    // WÓJKI: THREE FESTIVE UNCLE MUSICIANS SIDE-BY-SIDE!
    // Left: Barytonhorn | Center: Tenorhorn | Right: Saksofon Tenorowy
    // Super: "PIĘĆDZIESIĄTKA" (polewają wodę, wypijają i zioną ogniem!)
    // =====================================================================
    const ms = s * 0.78;
    const drawUncle = (
      ox: number,
      vestColor: string,
      hatColor: string,
      inst: 'baritone' | 'tenorhorn' | 'tenorsax',
      phaseShift: number
    ) => {
      const ub = Math.sin(opts.animTime * 7 + phaseShift) * 1.1;
      ctx.save();
      ctx.translate(Math.round(ox * ms * 4) / 4, 0);

      // Boots & folk trousers
      pxOut(ctx, -4.5, -6, 3.5, 6, '#1e293b', ms);
      pxOut(ctx, 1, -6, 3.5, 6, '#0f172a', ms);
      // White folk shirt + embroidered waistcoat!
      pxOut(ctx, -6, -16 + ub, 12, 10, '#f8fafc', ms);
      pxOut(ctx, -5, -15.5 + ub, 10, 9, vestColor, ms);
      px(ctx, -1.5, -15 + ub, 3, 8.5, '#f8fafc', ms);
      px(ctx, -1, -14.5 + ub, 2, 2.5, '#dc2626', ms); // folk ribbon tie
      // Jolly Uncle head + big mustache!
      pxOut(ctx, -4.5, -23.5 + ub, 9, 7.5, superStage === 'active' ? '#fca5a5' : skin, ms);
      pxOut(ctx, -5.5, -26 + ub, 11, 3, hatColor, ms); // folk cap / fedora
      px(ctx, -3.5, -27.5 + ub, 7, 2, hatColor, ms);
      px(ctx, -3.5, -25.5 + ub, 7, 1, '#facc15', ms); // hat ribbon
      px(ctx, 0.5, -21 + ub, 2, 2, '#ffffff', ms);
      px(ctx, 1.5, -21 + ub, 1, 2, '#0f172a', ms);
      pxOut(ctx, -1, -18 + ub, 6, 1.8, '#451a03', ms); // bushy uncle mustache!

      if (superStage === 'charge') {
        // Pouring "water" into shot glass ("PIĘĆDZIESIĄTKA!")
        if (inst === 'tenorhorn') {
          // Clear bottle pouring sparkling stream into 50ml shot glass!
          pxOut(ctx, 4, -27 + ub, 3.5, 7, '#e0f2fe', ms);
          px(ctx, 4.5, -24 + ub, 2.5, 3, '#38bdf8', ms); // "woda" label
          px(ctx, 7, -20 + ub, 1.5, 5, '#bae6fd', ms); // pouring water stream!
          pxOut(ctx, 5.5, -15 + ub, 4, 4.5, '#f0f9ff', ms); // 50ml kieliszek!
          px(ctx, 6, -13 + ub, 3, 2, '#7dd3fc', ms);
        } else {
          // Raising shot glasses to toast!
          pxOut(ctx, 5, -21 + ub, 3.5, 4, '#f0f9ff', ms);
          px(ctx, 5.5, -19.5 + ub, 2.5, 2, '#7dd3fc', ms);
        }
      } else if (superStage === 'active') {
        // Breathing roaring fire right out of their mouths!!
        pxOut(ctx, 3, -19 + ub, 4.5, 4, '#ef4444', ms);
        px(ctx, 5, -18.5 + ub, 5, 3, '#f97316', ms);
        px(ctx, 7, -18 + ub, 4, 2, '#fef08a', ms);
      } else {
        // Instrument rendering per uncle!
        if (inst === 'baritone') {
          // BARYTONHORN (large vertical oval brass horn with wide upright bell!)
          pxOut(ctx, 2, -18 + ub, 7, 11, '#eab308', ms);
          px(ctx, 3.5, -16 + ub, 3.5, 7, '#78350f', ms); // oval coil opening
          pxOut(ctx, 3 + atkKick * 0.5, -25 + ub, 6.5, 8, '#facc15', ms); // big upright baritone bell
          px(ctx, 4 + atkKick * 0.5, -24 + ub, 4.5, 2, '#451a03', ms);
          px(ctx, 4, -13 + ub, 3, 1.2, '#fef9c3', ms); // rotary valves
        } else if (inst === 'tenorhorn') {
          // TENORHORN (sleek golden oval tenor horn tilted forward!)
          pxOut(ctx, 2.5, -17 + ub, 6.5, 9, '#f59e0b', ms);
          px(ctx, 4, -15.5 + ub, 3, 5.5, '#78350f', ms);
          pxOut(ctx, 5.5 + atkKick * 0.6, -22 + ub, 5.5, 6.5, '#fde047', ms);
          px(ctx, 7 + atkKick * 0.6, -21 + ub, 3, 2, '#451a03', ms);
        } else {
          // SAKSOFON TENOROWY (large curved golden tenor sax!)
          pxOut(ctx, 4, -19 + ub, 3, 11, '#eab308', ms);
          pxOut(ctx, 4, -9.5 + ub, 8.5 + atkKick * 0.5, 3.5, '#facc15', ms);
          pxOut(ctx, 9.5 + atkKick * 0.5, -16.5 + ub, 5.5, 8.5, '#fef08a', ms);
          px(ctx, 10.5 + atkKick * 0.5, -15.5 + ub, 3.5, 3.5, '#451a03', ms);
        }
      }
      ctx.restore();
    };

    // Draw all 3 uncles in a hilarious tight folk trio!
    drawUncle(-13, '#15803d', '#78350f', 'baritone', 0);
    drawUncle(0, '#b91c1c', '#1e293b', 'tenorhorn', 1.4);
    drawUncle(13, '#1d4ed8', '#334155', 'tenorsax', 2.8);
  } else if (bossId === 'kapelmajster_jan') {
    // =====================================================================
    // KAPELMAJSTER JAN: Portly rotund Bandmaster with ceremonial Buława!
    // Normal: Sacral music | Super: "NAWODNIENIE" (turns green & vomits!)
    // =====================================================================
    const faceCol =
      superStage === 'charge' || superStage === 'active'
        ? '#a3e635' // hilarious seasick green!
        : skin;

    // Sturdy black polished boots
    pxOut(ctx, -8, -6, 6, 6, '#0f172a', s);
    pxOut(ctx, 2, -6, 6, 6, '#0f172a', s);
    // ROTUND, BIG ROUND BELLY in navy & gold ceremonial Kapelmistrz uniform!
    pxOut(ctx, -12, -19 + bounce, 24, 13.5, '#1e3a8a', s);
    pxOut(ctx, -13.5, -15.5 + bounce, 27, 8, '#1e3a8a', s); // extra round belly bulge!
    px(ctx, -11, -18 + bounce, 22, 2.5, '#2563eb', s);
    // Gold shoulder epaulets + straining golden buttons across big belly
    pxOut(ctx, -12.5, -19.5 + bounce, 5, 2.5, '#facc15', s);
    pxOut(ctx, 7.5, -19.5 + bounce, 5, 2.5, '#facc15', s);
    px(ctx, -1.5, -18 + bounce, 3, 12, '#172554', s);
    for (let btn = 0; btn < 4; btn++) {
      px(ctx, -1, -17 + btn * 3 + bounce, 2, 1.5, '#fde047', s);
    }
    // Red & gold ceremonial sash / belt under big belly
    px(ctx, -13, -9.5 + bounce, 26, 2.2, '#dc2626', s);
    px(ctx, -2.5, -9.8 + bounce, 5, 2.8, '#facc15', s);

    // Chubby cheeks Head + bushy gray mustache + Bandmaster Peaked Cap!
    pxOut(ctx, -6, -27 + bounce, 12, 8, faceCol, s);
    px(ctx, -5, -26 + bounce, 9, 3, superStage !== 'none' ? '#bef264' : skinLight, s);
    pxOut(ctx, -7.5, -31.5 + bounce, 15, 4.5, '#1e3a8a', s); // peaked cap
    px(ctx, -7.5, -28 + bounce, 15, 1.2, '#facc15', s); // gold band
    px(ctx, 1, -27 + bounce, 7, 1.5, '#090712', s); // black visor
    px(ctx, -1.5, -30.5 + bounce, 3, 2, '#fde047', s); // golden lyre emblem
    // Eyes
    px(ctx, 0.5, -24.5 + bounce, 2.2, 2, '#ffffff', s);
    px(ctx, 1.7, -24.5 + bounce, 1, 2, '#0f172a', s);
    // Bushy gray mustache
    pxOut(ctx, -1, -21.5 + bounce, 7, 2, '#e2e8f0', s);

    if (superStage === 'charge') {
      // Sweaty blue drops & puffed green cheeks!
      px(ctx, -5, -25 + bounce, 1.5, 2.5, '#38bdf8', s);
      pxOut(ctx, 2, -22 + bounce, 4.5, 3.5, '#84cc16', s);
    } else if (superStage === 'active') {
      // Open mouth vomiting comical green-teal "Nawodnienie" stream!
      pxOut(ctx, 3, -22 + bounce, 4, 4, '#365314', s);
      px(ctx, 5, -21 + bounce, 7, 3.5, '#84cc16', s);
      px(ctx, 8, -20 + bounce, 6, 3, '#2dd4bf', s);
    }

    // TALL CEREMONIAL BUŁAWA (Bandmaster Mace!)
    const maceLift = atkKick * 1.8;
    pxOut(ctx, 10, -29 - maceLift + bounce, 2, 24, '#f8fafc', s); // polished shaft
    px(ctx, 10, -24 - maceLift + bounce, 2, 12, '#facc15', s); // spiral gold cord
    pxOut(ctx, 8, -34 - maceLift + bounce, 6, 6, '#f59e0b', s); // big golden mace orb!
    px(ctx, 9, -33 - maceLift + bounce, 2.5, 2.5, '#fef9c3', s); // shine
    px(ctx, 7, -28.5 - maceLift + bounce, 2, 4, '#dc2626', s); // crimson tassel
    px(ctx, 13, -28.5 - maceLift + bounce, 2, 4, '#dc2626', s);
  } else if (bossId === 'pani_dyrektor') {
    // =====================================================================
    // PANI DYREKTOR: Elegant Director Woman!
    // Normal: Opera Singing | Super: "CIĘCIE BUDŻETOWE" (slashes red X on paper & throws it!)
    // =====================================================================
    // High-heeled shoes & tailored pencil skirt
    pxOut(ctx, -4.5, -5.5, 3.5, 5.5, '#1e1b4b', s);
    pxOut(ctx, 1.5, -5.5, 3.5, 5.5, '#1e1b4b', s);
    pxOut(ctx, -6, -12 + bounce, 12, 6.5, '#881337', s); // crimson-burgundy skirt
    // Tailored Director Blazer + white blouse + pearl necklace!
    pxOut(ctx, -7, -20 + bounce, 14, 8.5, '#be123c', s);
    px(ctx, -2.5, -19.5 + bounce, 5, 7, '#fff1f2', s);
    px(ctx, -2, -18.5 + bounce, 1.2, 1.2, '#ffffff', s); // pearls!
    px(ctx, -0.5, -17.5 + bounce, 1.2, 1.2, '#ffffff', s);
    px(ctx, 1, -18.5 + bounce, 1.2, 1.2, '#ffffff', s);
    // Head + sculpted updo hair bun + cat-eye glasses!
    pxOut(ctx, -4.5, -27.5 + bounce, 9.5, 7.5, skin, s);
    pxOut(ctx, -6, -31.5 + bounce, 12, 5, '#4c1d95', s); // stylish plum-auburn hair
    pxOut(ctx, -4, -35 + bounce, 7.5, 4.5, '#581c87', s); // tall director bun!
    px(ctx, -3, -34 + bounce, 5, 1.5, '#facc15', s); // golden hair comb
    // Cat-eye glasses
    pxOut(ctx, 0, -25.5 + bounce, 5.5, 2.5, '#0f172a', s);
    px(ctx, 0.8, -25 + bounce, 1.8, 1.5, '#e0f2fe', s);
    px(ctx, 3.2, -25 + bounce, 1.8, 1.5, '#e0f2fe', s);
    // Open singing mouth when attacking!
    if (opts.attacking && superStage === 'none') {
      pxOut(ctx, 1.5, -22.5 + bounce, 3.5, 2.8, '#e11d48', s);
      px(ctx, 2.2, -21.8 + bounce, 2, 1.4, '#4c0519', s);
    } else {
      px(ctx, 2, -22 + bounce, 3, 1, '#e11d48', s); // red lipstick
    }

    if (superStage === 'charge' || superStage === 'active') {
      // CIĘCIE BUDŻETOWE!! Holding giant white budget paper & slashing a giant RED X across it!
      pxOut(ctx, 7, -26 + bounce, 11, 13, '#ffffff', s);
      px(ctx, 8.5, -24 + bounce, 8, 1, '#94a3b8', s);
      px(ctx, 8.5, -21.5 + bounce, 7, 1, '#94a3b8', s);
      px(ctx, 8.5, -19 + bounce, 8, 1, '#94a3b8', s);
      // Giant RED X slash across the budget sheet!
      for (let d = 0; d < 8; d++) {
        px(ctx, 8 + d, -24.5 + d * 1.2 + bounce, 2, 2, '#ef4444', s);
        px(ctx, 15.5 - d, -24.5 + d * 1.2 + bounce, 2, 2, '#ef4444', s);
      }
      // Red marker pen in hand!
      pxOut(ctx, 4.5, -18 + bounce, 5, 1.8, '#dc2626', s);
    } else {
      // Silver retro vocal microphone for Singing attack!
      pxOut(ctx, 5.5, -21 + bounce, 2, 6, '#475569', s);
      pxOut(ctx, 4.5, -24.5 + bounce, 4, 4, '#cbd5e1', s);
      px(ctx, 5.5, -23.5 + bounce, 2, 2, '#ffffff', s);
    }
  } else if (bossId === 'himen_disco') {
    // COMICAL HIMEN #1 (Rival Route): Ginger Disco Afro, Star Shades, Gleaming WHITE Disco-Ball Sousaphone!
    pxOut(ctx, -6, -6, 5, 6, '#f8fafc', s);
    pxOut(ctx, 1, -6, 5, 6, '#f8fafc', s);
    px(ctx, -6, -2, 5, 2, '#ec4899', s);
    px(ctx, 1, -2, 5, 2, '#22d3ee', s);
    pxOut(ctx, -8, -17 + bounce, 16, 11, skin, s);
    px(ctx, -6.5, -16 + bounce, 13, 3.5, skinLight, s);
    pxOut(ctx, -8, -10 + bounce, 16, 4, '#ec4899', s);
    px(ctx, -7, -16 + bounce, 14, 3, '#a855f7', s);
    px(ctx, -2, -16 + bounce, 4, 3, '#facc15', s);
    pxOut(ctx, -5, -24 + bounce, 10, 7, skin, s);
    px(ctx, -6, -21 + bounce, 3, 4, '#ea580c', s);
    pxOut(ctx, -10.5, -35.5 + bounce, 21, 12.5, '#c2410c', s);
    px(ctx, -9, -37 + bounce, 18, 3.5, '#ea580c', s);
    px(ctx, -7, -36 + bounce, 12, 1.5, '#f97316', s);
    px(ctx, -7, -33 + bounce, 4, 3, '#ec4899', s);
    px(ctx, 1, -35 + bounce, 4, 3, '#22d3ee', s);
    px(ctx, 4.5, -30 + bounce, 4, 3, '#facc15', s);
    pxOut(ctx, -1, -23 + bounce, 7.5, 3, '#facc15', s);
    px(ctx, 0, -22 + bounce, 2, 1.2, '#ec4899', s);
    px(ctx, 4, -22 + bounce, 2, 1.2, '#22d3ee', s);
    pxOut(ctx, -12.5, -21.5 + bounce, 5.5, 13.5, '#cbd5e1', s);
    px(ctx, -11.5, -20.5 + bounce, 2.5, 11.5, '#ffffff', s);
    pxOut(ctx, -10.5, -9 + bounce, 17.5, 3.5, '#ffffff', s);
    px(ctx, -9.5, -6.5 + bounce, 15.5, 1, '#94a3b8', s);
    pxOut(ctx, -7.5, -33.5 + bounce, 7.5, 13.5, '#f1f5f9', s);
    pxOut(ctx, -2 + atkKick, -37.5 + bounce, 11.5, 13.5, '#ffffff', s);
    px(ctx, 0.5 + atkKick, -35.5 + bounce, 2.5, 2.5, '#ec4899', s);
    px(ctx, 3.5 + atkKick, -32.5 + bounce, 2.5, 2.5, '#38bdf8', s);
    px(ctx, 1 + atkKick, -29 + bounce, 2.5, 2.5, '#facc15', s);
    px(ctx, 6 + atkKick, -35.5 + bounce, 4, 9.5, '#1e1b4b', s);
  } else if (bossId === 'himen_kucharz') {
    // COMICAL HIMEN #2 (Rival Route): Ginger Chef Himen with WHITE soup-pot sousaphone!
    pxOut(ctx, -6, -6, 5, 6, '#334155', s);
    pxOut(ctx, 1, -6, 5, 6, '#1e293b', s);
    pxOut(ctx, -8, -17 + bounce, 16, 11, skin, s);
    pxOut(ctx, -7, -15.5 + bounce, 14, 10.5, '#f8fafc', s);
    px(ctx, -4.5, -12 + bounce, 9, 2, '#ef4444', s);
    pxOut(ctx, -5, -24 + bounce, 10, 7, skin, s);
    px(ctx, -6, -24 + bounce, 3, 5, '#ea580c', s);
    pxOut(ctx, 0, -19.5 + bounce, 6.5, 2.2, '#ea580c', s);
    px(ctx, 1, -19 + bounce, 4.5, 0.8, '#f97316', s);
    px(ctx, 1, -22 + bounce, 2, 2, '#ffffff', s);
    px(ctx, 2, -22 + bounce, 1, 2, '#0f172a', s);
    pxOut(ctx, -6, -30 + bounce, 12, 6, '#e2e8f0', s);
    pxOut(ctx, -9.5, -37.5 + bounce, 19, 8.5, '#ffffff', s);
    px(ctx, -5, -36.5 + bounce, 1, 6.5, '#cbd5e1', s);
    px(ctx, 0, -36.5 + bounce, 1, 6.5, '#cbd5e1', s);
    px(ctx, 5, -36.5 + bounce, 1, 6.5, '#cbd5e1', s);
    pxOut(ctx, -12.5, -21.5 + bounce, 5.5, 13.5, '#cbd5e1', s);
    px(ctx, -11.5, -20.5 + bounce, 2.5, 11.5, '#ffffff', s);
    pxOut(ctx, -10.5, -9 + bounce, 17.5, 3.5, '#ffffff', s);
    pxOut(ctx, -4 + atkKick, -34.5 + bounce, 12.5, 12.5, '#f8fafc', s);
    px(ctx, -3 + atkKick, -36.5 + bounce, 10.5, 2, '#94a3b8', s);
    px(ctx, 5 + atkKick, -32.5 + bounce, 4, 8.5, '#f97316', s);
    px(ctx, 5.5 + atkKick, -31 + bounce, 2, 2, '#9a3412', s);
    px(ctx, 6.5 + atkKick, -27 + bounce, 2, 2, '#9a3412', s);
  } else {
    // COMICAL HIMEN #3 (Rival Route): Ginger Bedhead, Pink Bathrobe King, WHITE Mega-Sousaphone!
    pxOut(ctx, -7.5, -5.5, 6.5, 5.5, '#f8fafc', s);
    pxOut(ctx, 1, -5.5, 6.5, 5.5, '#f8fafc', s);
    pxOut(ctx, -5.5, -7.5, 2, 2.5, '#fbcfe8', s);
    pxOut(ctx, 3.5, -7.5, 2, 2.5, '#fbcfe8', s);
    px(ctx, -2.5, -3, 1.5, 1.5, '#ec4899', s);
    px(ctx, 5.5, -3, 1.5, 1.5, '#ec4899', s);
    pxOut(ctx, -9, -18.5 + bounce, 18, 13.5, '#f472b6', s);
    px(ctx, -3.5, -18.5 + bounce, 7, 13.5, '#fbcfe8', s);
    px(ctx, -9, -10.5 + bounce, 18, 2.2, '#ffffff', s);
    pxOut(ctx, -5, -25.5 + bounce, 10, 7, skin, s);
    pxOut(ctx, -7.5, -28.5 + bounce, 15, 5, '#c2410c', s);
    px(ctx, -6.5, -28 + bounce, 13, 3, '#ea580c', s);
    px(ctx, -5, -28 + bounce, 9, 1.5, '#f97316', s);
    pxOut(ctx, -4, -33.5 + bounce, 8, 5, '#f59e0b', s);
    px(ctx, -1, -32 + bounce, 2, 2, '#ef4444', s);
    px(ctx, 1, -23.5 + bounce, 2, 2, '#ffffff', s);
    px(ctx, 2, -23.5 + bounce, 1, 2, '#0f172a', s);
    pxOut(ctx, -14.5, -24.5 + bounce, 6.5, 16.5, '#cbd5e1', s);
    px(ctx, -13.5, -23.5 + bounce, 2.5, 14.5, '#ffffff', s);
    pxOut(ctx, -12.5, -9.5 + bounce, 20.5, 4, '#f8fafc', s);
    px(ctx, -11.5, -9 + bounce, 18.5, 1.5, '#ffffff', s);
    pxOut(ctx, -9.5, -36.5 + bounce, 8.5, 14.5, '#f1f5f9', s);
    pxOut(ctx, -3 + atkKick, -41.5 + bounce, 14.5, 16.5, '#ffffff', s);
    px(ctx, -3 + atkKick, -41.5 + bounce, 2, 16.5, '#facc15', s);
    px(ctx, 6 + atkKick, -38.5 + bounce, 6, 11, '#1e293b', s);
    px(ctx, 7.5 + atkKick, -36 + bounce, 3, 6.5, '#090712', s);
  }

  ctx.restore();
}

export function drawSonicProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  style: ProjectileStyle,
  pitch: PitchLevel,
  facing: 1 | -1,
  time: number
): void {
  const pitchColor = PITCH_LABELS[pitch].color;
  ctx.save();
  ctx.translate(Math.round(x * 4) / 4, Math.round(y * 4) / 4);

  if (style === 'fire_breath') {
    // Roaring pixel fire stream from Wójki's "Pięćdziesiątka"!
    const flick = Math.sin(time * 32 + x * 0.1) * 3;
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(0, flick * 0.4, radius + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(facing * 2, -flick * 0.3, radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(facing * 4, 0, radius * 0.46, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'vomit_wave') {
    // Comical bubbly green-aqua "Nawodnienie" splash globule from Kapelmajster Jan!
    ctx.fillStyle = '#365314';
    ctx.beginPath();
    ctx.arc(0, 0, radius + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.arc(-radius * 0.25, radius * 0.2, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ecfccb';
    ctx.beginPath();
    ctx.arc(-radius * 0.3, -radius * 0.3, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'sacral_note') {
    // Ornate golden sacral organ note!
    ctx.fillStyle = '#090712';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-2, -6, 4, 12);
    ctx.fillRect(-6, -2, 12, 4);
  } else if (style === 'sing_wave') {
    // Operatic magenta-pink singing waves from Pani Dyrektor!
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, radius, facing === 1 ? -0.95 : Math.PI - 0.95, facing === 1 ? 0.95 : Math.PI + 0.95);
    ctx.stroke();
    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.72, facing === 1 ? -0.9 : Math.PI - 0.9, facing === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('♪', 0, 5);
  } else if (style === 'budget_cut') {
    // Spinning white Budget Paper Sheet with giant RED X slashed across it!
    ctx.rotate(time * 12 * facing);
    ctx.fillStyle = '#090712';
    ctx.fillRect(-15, -18, 30, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-13.5, -16.5, 27, 33);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-10, -11, 20, 2);
    ctx.fillRect(-10, -5, 16, 2);
    ctx.fillRect(-10, 1, 20, 2);
    ctx.fillRect(-10, 7, 14, 2);
    // Bold Red X!
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-10, -12);
    ctx.lineTo(10, 12);
    ctx.moveTo(10, -12);
    ctx.lineTo(-10, 12);
    ctx.stroke();
  } else if (style === 'super_wave') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, radius, facing === 1 ? -1.12 : Math.PI - 1.12, facing === 1 ? 1.12 : Math.PI + 1.12);
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, radius, facing === 1 ? -1.12 : Math.PI - 1.12, facing === 1 ? 1.12 : Math.PI + 1.12);
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-facing * 13, 0, radius * 0.82, facing === 1 ? -1.1 : Math.PI - 1.1, facing === 1 ? 1.1 : Math.PI + 1.1);
    ctx.stroke();

    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-facing * 25, 0, radius * 0.62, facing === 1 ? -1.05 : Math.PI - 1.05, facing === 1 ? 1.05 : Math.PI + 1.05);
    ctx.stroke();
  } else if (style === 'bass_cone') {
    ctx.strokeStyle = '#090712';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, facing === 1 ? -0.95 : Math.PI - 0.95, facing === 1 ? 0.95 : Math.PI + 0.95);
    ctx.stroke();
    ctx.strokeStyle = pitchColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, facing === 1 ? -0.95 : Math.PI - 0.95, facing === 1 ? 0.95 : Math.PI + 0.95);
    ctx.stroke();
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-facing * 6, 0, radius * 0.65, facing === 1 ? -0.85 : Math.PI - 0.85, facing === 1 ? 0.85 : Math.PI + 0.85);
    ctx.stroke();
  } else if (style === 'trumpet_burst') {
    ctx.fillStyle = '#090712';
    ctx.fillRect(-7, -5, 14, 10);
    ctx.fillStyle = pitchColor;
    ctx.fillRect(-6, -4, 12, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -3, 4, 3);
    ctx.fillRect(2, -14, 3, 14);
    ctx.fillRect(2, -14, 8, 4);
  } else if (style === 'trombone_slide') {
    const wobble = Math.sin(time * 28) * 3;
    ctx.fillStyle = '#090712';
    ctx.fillRect(-19, -6 + wobble, 38, 12);
    ctx.fillStyle = pitchColor;
    ctx.fillRect(-18, -5 + wobble, 36, 10);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-14, -2 + wobble, 28, 4);
  } else if (style === 'piccolo_spiral') {
    ctx.rotate(time * 14);
    ctx.fillStyle = '#090712';
    ctx.fillRect(-9, -4, 18, 8);
    ctx.fillRect(-4, -9, 8, 18);
    ctx.fillStyle = pitchColor;
    ctx.fillRect(-8, -3, 16, 6);
    ctx.fillRect(-3, -8, 6, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -3, 6, 6);
  } else if (style === 'boss_orb') {
    ctx.fillStyle = '#090712';
    ctx.beginPath();
    ctx.arc(0, 0, radius + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#090712';
    ctx.fillRect(-6, -5, 12, 10);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(-5, -4, 10, 8);
    ctx.fillStyle = '#ffe4e6';
    ctx.fillRect(2, -12, 3, 12);
    ctx.fillRect(2, -12, 6, 3);
  }

  ctx.restore();
}

export function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  accent = '#f59e0b'
): void {
  ctx.save();
  ctx.font = 'bold 12px "Pixelify Sans", monospace';
  const metrics = ctx.measureText(text);
  const padX = 9;
  const w = Math.ceil(metrics.width + padX * 2);
  const h = 24;
  const bx = Math.round(x - w / 2);
  const by = Math.round(y - h);

  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(bx, by, w, h);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, w, h);

  ctx.fillStyle = accent;
  ctx.fillRect(bx + 2, by + h - 3, w - 4, 2);

  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(x - 4, by + h);
  ctx.lineTo(x + 4, by + h);
  ctx.lineTo(x, by + h + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, by + h / 2 - 1);
  ctx.restore();
}

export function drawPickupPixelSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'decibel' | 'health' | 'energy' | 'patolog',
  time: number
): void {
  const s = 1.65;
  ctx.save();
  ctx.translate(Math.round(x * 4) / 4, Math.round(y * 4) / 4);

  if (kind === 'health') {
    // APTECZKA: Butelka piwa z czerwoną etykietą! (Crisp 4K pixel art)
    // Subtle warm glow outline
    ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
    ctx.fillRect(-7 * s, -12 * s, 14 * s, 23 * s);

    // Bottle cap (gold crown cap)
    pxOut(ctx, -2, -11.5, 4, 1.8, '#facc15', s);
    px(ctx, -1.5, -11.3, 1.5, 0.8, '#fef9c3', s);

    // Slim bottle neck (amber-brown glass)
    pxOut(ctx, -1.7, -9.8, 3.4, 4.6, '#78350f', s);
    px(ctx, -1.1, -9.4, 1.1, 4.0, '#b45309', s);
    px(ctx, -0.9, -9.2, 0.5, 3.4, '#fde68a', s); // glass glint

    // Bottle shoulders (widening curve)
    pxOut(ctx, -3.5, -5.2, 7, 2.4, '#78350f', s);
    px(ctx, -2.8, -4.8, 2.2, 1.8, '#b45309', s);
    px(ctx, 1.8, -4.8, 1.2, 1.8, '#451a03', s);

    // Main bottle body (classic brown beer bottle)
    pxOut(ctx, -4.5, -2.8, 9, 12.2, '#78350f', s);
    px(ctx, -3.8, -2.4, 2.5, 11.2, '#92400e', s);
    px(ctx, -3.2, -2.0, 1.0, 10.2, '#d97706', s);
    px(ctx, 2.2, -2.4, 1.8, 11.2, '#451a03', s);
    // Crisp white specular highlight along left glass edge
    px(ctx, -3.4, -1.5, 0.7, 3.2, '#fef3c7', s);
    px(ctx, -3.4, 6.2, 0.7, 2.0, '#fef3c7', s);

    // BRIGHT RED LABEL (Czerwona etykieta!)
    pxOut(ctx, -4.4, 0.2, 8.8, 5.6, '#dc2626', s);
    px(ctx, -4.0, 0.6, 8.0, 1.4, '#ef4444', s);
    px(ctx, -4.0, 4.6, 8.0, 0.9, '#991b1b', s);
    // Tiny white & gold emblem stripe on the red label
    px(ctx, -3.2, 2.3, 6.4, 1.5, '#fef2f2', s);
    px(ctx, -1.4, 1.8, 2.8, 2.5, '#facc15', s);
    px(ctx, -0.6, 2.3, 1.2, 1.5, '#dc2626', s);

    // Bottle base rim
    px(ctx, -4.2, 8.6, 8.4, 0.8, '#451a03', s);
  } else if (kind === 'patolog') {
    // PATOLOG: Ikona papierosa z żarzącą końcówką i smugą dymu!
    const pulse = (Math.sin(time * 8) + 1) * 0.5;
    // Soft luminous aura so the 1-per-level pickup stands out clearly
    ctx.fillStyle = `rgba(248, 250, 252, ${0.14 + pulse * 0.14})`;
    ctx.fillRect(-13 * s, -8 * s, 26 * s, 14 * s);

    // Animated rising gray-white pixel smoke curls from burning tip (right side)
    const drift1 = ((time * 10) % 7);
    const drift2 = ((time * 10 + 3.5) % 7);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    px(ctx, 8.5 + Math.sin(time * 5) * 1.1, -3.5 - drift1, 2.2, 2.2, 'rgba(226, 232, 240, 0.78)', s);
    px(ctx, 9.2 + Math.cos(time * 4) * 1.3, -4.0 - drift2, 2.8, 2.4, 'rgba(203, 213, 225, 0.58)', s);

    // Tilted slightly or crisp horizontal cigarette body
    // Orange cork filter (left)
    pxOut(ctx, -10.5, -2.4, 6.2, 4.8, '#ea580c', s);
    px(ctx, -10.0, -2.0, 5.4, 1.6, '#fb923c', s);
    px(ctx, -9.2, -0.2, 0.8, 0.8, '#c2410c', s);
    px(ctx, -7.2, 0.6, 0.8, 0.8, '#c2410c', s);
    px(ctx, -5.6, -0.8, 0.8, 0.8, '#c2410c', s);
    // Gold filter band
    px(ctx, -4.6, -2.4, 0.9, 4.8, '#facc15', s);

    // White cigarette paper tube
    pxOut(ctx, -3.8, -2.4, 11.4, 4.8, '#f8fafc', s);
    px(ctx, -3.4, -2.0, 10.6, 1.4, '#ffffff', s);
    px(ctx, -3.4, 0.9, 10.6, 1.2, '#cbd5e1', s);

    // Charred ash & glowing red-orange burning ember (right tip)
    pxOut(ctx, 7.4, -2.4, 1.8, 4.8, '#475569', s);
    pxOut(ctx, 9.0, -2.3, 2.0, 4.6, pulse > 0.5 ? '#ef4444' : '#dc2626', s);
    px(ctx, 9.6, -1.5, 1.1, 3.0, pulse > 0.4 ? '#facc15' : '#fb923c', s);
  } else if (kind === 'decibel') {
    // Golden pixel-art dB coin
    pxOut(ctx, -6.5, -6.5, 13, 13, '#d97706', s);
    px(ctx, -5.5, -5.5, 11, 11, '#f59e0b', s);
    px(ctx, -4.5, -4.5, 9, 2.5, '#fef08a', s);
    ctx.fillStyle = '#090712';
    ctx.font = 'bold 11px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('dB', 0, 1);
  } else {
    // Energy lightning battery
    pxOut(ctx, -6, -7, 12, 14, '#0284c7', s);
    px(ctx, -5, -6, 10, 12, '#0ea5e9', s);
    px(ctx, -3, -8.5, 6, 1.8, '#bae6fd', s);
    px(ctx, 0.5, -4.5, 2.5, 3.5, '#fef08a', s);
    px(ctx, -2.5, -1.5, 5.5, 2.2, '#fde047', s);
    px(ctx, -2.5, 0.5, 2.5, 3.8, '#fef08a', s);
  }

  ctx.restore();
}
