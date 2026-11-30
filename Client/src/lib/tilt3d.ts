import type React from 'react';

const reducedMotionQuery = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const hoverCapableQuery = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * Updates CSS custom properties (--rx, --ry, --gx, --gy) directly on the
 * target DOM node so 3D perspective tilt runs at 60/120fps without React re-renders.
 */
export function applyTilt3D(
  event: React.PointerEvent<HTMLElement>,
  maxDeg = 4.5,
): void {
  if (event.pointerType !== 'mouse' || reducedMotionQuery() || !hoverCapableQuery()) {
    return;
  }

  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  const ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

  const rx = ((0.5 - ny) * (maxDeg * 2)).toFixed(2);
  const ry = ((nx - 0.5) * (maxDeg * 2)).toFixed(2);

  el.style.setProperty('--rx', `${rx}deg`);
  el.style.setProperty('--ry', `${ry}deg`);
  el.style.setProperty('--gx', `${(nx * 100).toFixed(1)}%`);
  el.style.setProperty('--gy', `${(ny * 100).toFixed(1)}%`);
  el.style.setProperty('--tilt-active', '1');
}

export function resetTilt3D(el: HTMLElement | null): void {
  if (!el) return;
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
  el.style.setProperty('--gx', '50%');
  el.style.setProperty('--gy', '50%');
  el.style.setProperty('--tilt-active', '0');
}
