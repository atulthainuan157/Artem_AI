import React, { useEffect, useRef, useState, useCallback } from 'react';

/**
 * CursorSpotlight — renders a soft radial glow that follows the mouse cursor.
 * Enhances the premium feel of the UI without impacting interactivity.
 */
const CursorSpotlight: React.FC = () => {
  const spotlightRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const position = useRef({ x: 0, y: 0 });
  const trailPosition = useRef({ x: 0, y: 0 });
  const rafId = useRef<number>(0);

  const updatePosition = useCallback(() => {
    // Smooth trail follows the spotlight with lerp
    trailPosition.current.x += (position.current.x - trailPosition.current.x) * 0.08;
    trailPosition.current.y += (position.current.y - trailPosition.current.y) * 0.08;

    if (spotlightRef.current) {
      spotlightRef.current.style.transform = `translate(${position.current.x}px, ${position.current.y}px)`;
    }
    if (trailRef.current) {
      trailRef.current.style.transform = `translate(${trailPosition.current.x}px, ${trailPosition.current.y}px)`;
    }

    rafId.current = requestAnimationFrame(updatePosition);
  }, []);

  useEffect(() => {
    // Skip on touch devices
    if (window.matchMedia('(hover: none)').matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      position.current = { x: e.clientX, y: e.clientY };
      if (!visible) setVisible(true);
    };

    const handleMouseLeave = () => setVisible(false);
    const handleMouseEnter = () => setVisible(true);

    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    document.documentElement.addEventListener('mouseenter', handleMouseEnter);

    rafId.current = requestAnimationFrame(updatePosition);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      document.documentElement.removeEventListener('mouseenter', handleMouseEnter);
      cancelAnimationFrame(rafId.current);
    };
  }, [visible, updatePosition]);

  if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) {
    return null;
  }

  return (
    <>
      {/* Primary spotlight */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="cursor-spotlight"
        style={{ opacity: visible ? 1 : 0 }}
      />
      {/* Trailing glow */}
      <div
        ref={trailRef}
        aria-hidden="true"
        className="cursor-trail"
        style={{ opacity: visible ? 1 : 0 }}
      />
    </>
  );
};

export default CursorSpotlight;
