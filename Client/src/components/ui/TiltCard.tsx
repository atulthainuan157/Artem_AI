import React, { useRef, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  /** Maximum tilt angle in degrees, default 6 */
  maxTilt?: number;
  /** Glare effect, default true */
  glare?: boolean;
  className?: string;
}

/**
 * TiltCard — applies a subtle 3D perspective tilt on hover,
 * with an optional glare highlight that follows the cursor.
 */
const TiltCard: React.FC<TiltCardProps> = ({
  children,
  maxTilt = 6,
  glare = true,
  className,
  ...props
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotateX = (0.5 - y) * maxTilt * 2;
      const rotateY = (x - 0.5) * maxTilt * 2;

      cardRef.current.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;

      if (glareRef.current && glare) {
        glareRef.current.style.opacity = '1';
        glareRef.current.style.background = `radial-gradient(
          circle at ${x * 100}% ${y * 100}%,
          rgba(255, 255, 255, 0.12) 0%,
          transparent 60%
        )`;
      }
    },
    [maxTilt, glare],
  );

  const handleMouseLeave = useCallback(() => {
    if (cardRef.current) {
      cardRef.current.style.transform = 'perspective(800px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  }, []);

  return (
    <div
      ref={cardRef}
      className={cn('relative transition-transform duration-300 ease-out will-change-transform', className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {children}
      {glare && (
        <div
          ref={glareRef}
          aria-hidden="true"
          className="absolute inset-0 rounded-[inherit] pointer-events-none transition-opacity duration-300 z-10"
          style={{ opacity: 0 }}
        />
      )}
    </div>
  );
};

export default TiltCard;
