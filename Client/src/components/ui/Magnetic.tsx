import React, { useRef, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface MagneticProps {
  children: React.ReactNode;
  className?: string;
  /** Strength of the magnetic pull (0-1), default 0.3 */
  strength?: number;
  /** Max displacement in pixels, default 8 */
  maxDistance?: number;
  as?: React.ElementType;
}

/**
 * Magnetic — wraps any element and adds a subtle magnetic hover effect
 * where the content is pulled toward the cursor position.
 */
const Magnetic: React.FC<MagneticProps> = ({
  children,
  className,
  strength = 0.3,
  maxDistance = 8,
  as: Component = 'div',
}) => {
  const ref = useRef<HTMLElement>(null);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = (e.clientX - centerX) * strength;
      const deltaY = (e.clientY - centerY) * strength;
      const clampedX = Math.max(-maxDistance, Math.min(maxDistance, deltaX));
      const clampedY = Math.max(-maxDistance, Math.min(maxDistance, deltaY));
      ref.current.style.transform = `translate(${clampedX}px, ${clampedY}px)`;
    },
    [strength, maxDistance],
  );

  const handleMouseLeave = useCallback(() => {
    if (ref.current) {
      ref.current.style.transform = 'translate(0, 0)';
    }
  }, []);

  return (
    <Component
      ref={ref}
      className={cn('transition-transform duration-300 ease-out', className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </Component>
  );
};

export default Magnetic;
