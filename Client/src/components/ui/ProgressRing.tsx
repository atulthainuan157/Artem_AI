import React from 'react';
import { cn, getReadinessColor } from '@/lib/utils';
import { isReducedMotion } from '@/lib/motion';

interface ProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  showValue?: boolean;
  valueSuffix?: string;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  max = 100,
  size = 110,
  strokeWidth = 8,
  color,
  trackColor,
  showValue = true,
  valueSuffix = '%',
  label,
  className,
  children,
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  const ringColor = color || getReadinessColor(percentage);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div
      className={cn('relative inline-flex items-center justify-center select-none', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(percentage)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
    >
      <svg width={size} height={size} className="-rotate-90">
        {/* Track circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor || 'var(--surface-soft)'}
          strokeWidth={strokeWidth}
        />
        {/* Indicator circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className={cn(
            isReducedMotion() ? '' : 'transition-[stroke-dashoffset] duration-700 ease-out',
          )}
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2 pointer-events-none">
        {children ? (
          children
        ) : (
          <>
            {showValue && (
              <span className="text-heading-3 font-bold text-text-primary leading-none tracking-tight">
                {Math.round(percentage)}
                {valueSuffix && <span className="text-body-sm font-normal text-text-muted">{valueSuffix}</span>}
              </span>
            )}
            {label && (
              <span className="text-[0.6875rem] font-medium text-text-muted mt-1 uppercase tracking-wider">
                {label}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProgressRing;

