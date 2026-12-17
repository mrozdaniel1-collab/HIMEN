import { useEffect, useRef } from 'react';
import { drawBossPixelSprite, drawHeroPixelSprite } from '../game/pixelSprites';
import { BossId, HeroAppearance, HeroId } from '../game/types';

interface HeroPreviewProps {
  heroId: HeroId;
  appearance: HeroAppearance;
  width?: number;
  height?: number;
  scale?: number;
  blowing?: boolean;
}

export function CharacterPreview({
  heroId,
  appearance,
  width = 140,
  height = 140,
  scale = 3.1,
  blowing = false,
}: HeroPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.save();
      ctx.clearRect(0, 0, width * 4, height * 4);
      // 4x width * 4x height = 16x base pixel density (4x more pixels than previous 2x)
      ctx.scale(4, 4);

      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.fillRect(16, height - 22, width - 32, 8);

      drawHeroPixelSprite(ctx, width / 2, height - 16, heroId, appearance, {
        facing: 1,
        scale,
        walkPhase: t * 3.4,
        blowing: blowing ? 0.9 : Math.max(0, Math.sin(t * 2.6) - 0.65) * 2,
        hurtFlash: false,
        beatPulse: (Math.sin(t * 6) + 1) * 0.5,
      });
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [heroId, appearance, width, height, scale, blowing]);

  return (
    <canvas
      ref={canvasRef}
      width={width * 4}
      height={height * 4}
      style={{ width, height }}
      className="pixel-canvas block mx-auto"
    />
  );
}

interface BossPreviewProps {
  bossId: BossId;
  width?: number;
  height?: number;
}

export function BossPreview({ bossId, width = 140, height = 140 }: BossPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const bossScale = bossId === 'wojki' ? 0.46 : 0.68;
      ctx.save();
      ctx.clearRect(0, 0, width * 4, height * 4);
      ctx.scale(4, 4);
      ctx.scale(bossScale, bossScale);
      drawBossPixelSprite(ctx, width / (2 * bossScale), (height - 8) / bossScale, bossId, {
        facing: -1,
        animTime: t,
        hurtFlash: false,
        attacking: Math.sin(t * 3) > 0.7,
        phase: 1,
        beatPulse: (Math.sin(t * 5) + 1) * 0.5,
        superStage: 'none',
      });
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [bossId, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width * 4}
      height={height * 4}
      style={{ width, height }}
      className="pixel-canvas block mx-auto"
    />
  );
}
