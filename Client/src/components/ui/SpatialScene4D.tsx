import React, { useEffect, useRef } from 'react';
import { useThemeStore } from '@/stores/themeStore';

export interface Vec4 {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  depth: number;
}

// 16 vertices of a 4D hypercube (tesseract) in [-1, 1]^4
export const TESSERACT_VERTICES: Vec4[] = Array.from({ length: 16 }, (_, i) => ({
  x: i & 1 ? 1 : -1,
  y: i & 2 ? 1 : -1,
  z: i & 4 ? 1 : -1,
  w: i & 8 ? 1 : -1,
}));

// 32 edges connecting vertices differing by exactly one bit
export const TESSERACT_EDGES: Array<[number, number]> = (() => {
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < 16; i += 1) {
    for (let bit = 0; bit < 4; bit += 1) {
      const j = i ^ (1 << bit);
      if (i < j) edges.push([i, j]);
    }
  }
  return edges;
})();

/**
 * Rotates a 4D point through XW, YW, and XZ planes over time (t) and
 * projects it from 4D -> 3D -> 2D screen space with perspective foreshortening.
 */
export function project4DTo2D(
  v: Vec4,
  angleA: number,
  angleB: number,
  cx: number,
  cy: number,
  scale: number,
): ProjectedPoint {
  const cosA = Math.cos(angleA);
  const sinA = Math.sin(angleA);
  const cosB = Math.cos(angleB);
  const sinB = Math.sin(angleB);

  // Rotate in XW plane (the true 4D rotation)
  const x1 = v.x * cosA - v.w * sinA;
  const w1 = v.x * sinA + v.w * cosA;

  // Rotate in YW plane
  const y1 = v.y * cosB - w1 * sinB;
  const w2 = v.y * sinB + w1 * cosB;

  // Rotate in XZ plane for 3D tumble
  const x2 = x1 * cosB - v.z * sinB;
  const z1 = x1 * sinB + v.z * cosB;

  // Project 4D -> 3D
  const wDistance = 3.1;
  const p4 = 1 / (wDistance - w2);
  const x3 = x2 * p4;
  const y3 = y1 * p4;
  const z3 = z1 * p4;

  // Project 3D -> 2D
  const zDistance = 2.6;
  const p3 = 1 / (zDistance - z3);

  return {
    x: cx + x3 * scale * p3 * 3.1,
    y: cy + y3 * scale * p3 * 3.1,
    depth: p3 * p4,
  };
}

interface SpatialScene4DProps {
  variant?: 'hero' | 'ambient';
  className?: string;
}

const SpatialScene4D: React.FC<SpatialScene4DProps> = ({
  variant = 'ambient',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent?.clientWidth || window.innerWidth;
      height = parent?.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || width <= 0 || height <= 0) return;
      targetPointerX = (e.clientX / width - 0.5) * 0.45;
      targetPointerY = (e.clientY / height - 0.5) * 0.35;
    };

    resize();
    window.addEventListener('resize', resize);
    if (!prefersReduced) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }

    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const elapsed = prefersReduced ? 1.4 : (now - startTime) * 0.00055;
      pointerX += (targetPointerX - pointerX) * 0.06;
      pointerY += (targetPointerY - pointerY) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const isLight = theme === 'light';
      const gridAlpha = variant === 'hero' ? (isLight ? 0.14 : 0.16) : isLight ? 0.07 : 0.08;
      const edgeCobalt = isLight
        ? `rgba(41, 66, 255, ${variant === 'hero' ? 0.24 : 0.11})`
        : `rgba(91, 115, 255, ${variant === 'hero' ? 0.3 : 0.14})`;
      const edgeCyan = isLight
        ? `rgba(14, 116, 144, ${variant === 'hero' ? 0.22 : 0.1})`
        : `rgba(34, 211, 238, ${variant === 'hero' ? 0.26 : 0.12})`;
      const nodeLime = isLight
        ? `rgba(54, 83, 20, ${variant === 'hero' ? 0.35 : 0.18})`
        : `rgba(212, 243, 121, ${variant === 'hero' ? 0.45 : 0.22})`;

      // 1. Subtle 3D Perspective Floor Grid
      const horizonY = variant === 'hero' ? height * 0.56 : height * 0.72;
      const vanishX = width * 0.5 + pointerX * 90;
      const floorHeight = height - horizonY;

      if (floorHeight > 20) {
        ctx.save();
        ctx.strokeStyle = isLight
          ? `rgba(41, 66, 255, ${gridAlpha})`
          : `rgba(34, 211, 238, ${gridAlpha})`;
        ctx.lineWidth = 1;

        const rays = 14;
        for (let i = -rays; i <= rays; i += 1) {
          const spreadX = vanishX + i * (width / 7);
          ctx.beginPath();
          ctx.moveTo(vanishX + i * 16, horizonY);
          ctx.lineTo(spreadX, height);
          ctx.stroke();
        }

        const bands = 7;
        for (let b = 1; b <= bands; b += 1) {
          const frac = Math.pow(b / bands, 1.85);
          const y = horizonY + frac * floorHeight;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. 4D Tesseract Wireframe Projection
      const cx =
        variant === 'hero'
          ? width * (width >= 1024 ? 0.74 : 0.5) + pointerX * 42
          : width * 0.84 + pointerX * 28;
      const cy =
        variant === 'hero'
          ? height * 0.48 + pointerY * 34
          : height * 0.3 + pointerY * 22;
      const scale =
        variant === 'hero'
          ? Math.min(width, height) * 0.34
          : Math.min(width, height) * 0.22;

      const angleA = elapsed + pointerX * 0.9;
      const angleB = elapsed * 0.72 + pointerY * 0.8 + 0.45;

      const projected = TESSERACT_VERTICES.map((v) =>
        project4DTo2D(v, angleA, angleB, cx, cy, scale),
      );

      for (let idx = 0; idx < TESSERACT_EDGES.length; idx += 1) {
        const [aIdx, bIdx] = TESSERACT_EDGES[idx];
        const a = projected[aIdx];
        const b = projected[bIdx];
        const isOuter = (aIdx & 8) !== 0 && (bIdx & 8) !== 0;

        ctx.beginPath();
        ctx.strokeStyle = isOuter ? edgeCyan : edgeCobalt;
        ctx.lineWidth = variant === 'hero' ? (isOuter ? 1.35 : 1.05) : 0.9;
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Depth-scaled glowing vertices
      ctx.fillStyle = nodeLime;
      for (const p of projected) {
        const radius = Math.max(1.2, Math.min(3.2, p.depth * 14));
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (prefersReduced) {
      drawFrame(startTime);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [theme, variant]);

  return (
    <div
      className={`pointer-events-none select-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};

export default SpatialScene4D;
