import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import SpatialScene4D, {
  project4DTo2D,
  TESSERACT_VERTICES,
  TESSERACT_EDGES,
} from './SpatialScene4D';

describe('SpatialScene4D math and rendering', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('defines a complete 4D tesseract topology (16 vertices, 32 edges)', () => {
    expect(TESSERACT_VERTICES).toHaveLength(16);
    expect(TESSERACT_EDGES).toHaveLength(32);
  });

  it('projects 4D coordinates into finite 2D coordinates with positive depth', () => {
    const pt = project4DTo2D({ x: 1, y: -1, z: 1, w: 1 }, 0.6, 0.4, 400, 300, 120);
    expect(Number.isFinite(pt.x)).toBe(true);
    expect(Number.isFinite(pt.y)).toBe(true);
    expect(pt.depth).toBeGreaterThan(0);
  });

  it('renders an aria-hidden spatial canvas cleanly', () => {
    const { container } = render(<SpatialScene4D variant="ambient" />);
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('canvas')).toBeInTheDocument();
  });
});
