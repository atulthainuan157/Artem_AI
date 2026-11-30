import type React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { applyTilt3D, resetTilt3D } from './tilt3d';

describe('tilt3d helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sets pointer-driven --rx, --ry, --gx, --gy, and --tilt-active CSS variables for mouse events', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('hover: hover'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    const el = document.createElement('div');
    el.getBoundingClientRect = () =>
      ({
        left: 100,
        top: 50,
        width: 200,
        height: 100,
        right: 300,
        bottom: 150,
        x: 100,
        y: 50,
        toJSON: () => {},
      }) as DOMRect;

    applyTilt3D(
      {
        pointerType: 'mouse',
        clientX: 300,
        clientY: 50,
        currentTarget: el,
      } as unknown as React.PointerEvent<HTMLElement>,
      4,
    );

    expect(el.style.getPropertyValue('--rx')).toBe('4.00deg');
    expect(el.style.getPropertyValue('--ry')).toBe('4.00deg');
    expect(el.style.getPropertyValue('--gx')).toBe('100.0%');
    expect(el.style.getPropertyValue('--gy')).toBe('0.0%');
    expect(el.style.getPropertyValue('--tilt-active')).toBe('1');

    resetTilt3D(el);
    expect(el.style.getPropertyValue('--rx')).toBe('0deg');
    expect(el.style.getPropertyValue('--ry')).toBe('0deg');
    expect(el.style.getPropertyValue('--gx')).toBe('50%');
    expect(el.style.getPropertyValue('--gy')).toBe('50%');
    expect(el.style.getPropertyValue('--tilt-active')).toBe('0');
  });

  it('does not apply tilt when prefers-reduced-motion is active', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    const el = document.createElement('div');
    applyTilt3D(
      {
        pointerType: 'mouse',
        clientX: 200,
        clientY: 100,
        currentTarget: el,
      } as unknown as React.PointerEvent<HTMLElement>,
      4,
    );

    expect(el.style.getPropertyValue('--rx')).toBe('');
  });
});
