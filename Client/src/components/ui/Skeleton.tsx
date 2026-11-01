import React from 'react';
import { cn } from '@/lib/utils';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

const Skeleton: React.FC<SkeletonProps> = ({ className, variant = 'text', width, height }) => {
  const variants = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  return (
    <div
      className={cn('skeleton', variants[variant], className)}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
};

const SkeletonCard: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('card-base p-5', className)}>
    <div className="flex items-center gap-3 mb-4">
      <Skeleton variant="circular" width={40} height={40} />
      <div className="flex-1">
        <Skeleton width="60%" className="mb-2" />
        <Skeleton width="40%" className="h-3" />
      </div>
    </div>
    <Skeleton className="mb-2" />
    <Skeleton width="80%" className="mb-2" />
    <Skeleton width="50%" />
  </div>
);

const SkeletonStat: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('card-base p-5 space-y-3', className)}>
    <div className="flex items-center justify-between">
      <Skeleton width="40%" className="h-4" />
      <Skeleton variant="circular" width={32} height={32} />
    </div>
    <Skeleton width="55%" className="h-8" />
    <Skeleton width="75%" className="h-3" />
  </div>
);

const SkeletonChart: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('card-base p-5', className)}>
    <Skeleton width="40%" className="mb-4 h-5" />
    <div className="flex items-end gap-2 h-48">
      {[45, 65, 80, 50, 85, 95, 60, 75].map((h, i) => (
        <Skeleton key={i} variant="rectangular" className="flex-1" height={`${h}%`} />
      ))}
    </div>
  </div>
);

const SkeletonList: React.FC<{ rows?: number; className?: string }> = ({ rows = 4, className }) => (
  <div className={cn('card-base p-5 space-y-3', className)}>
    <Skeleton width="30%" className="h-5 mb-4" />
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-none">
        <div className="flex items-center gap-3 flex-1">
          <Skeleton variant="circular" width={32} height={32} />
          <div className="space-y-1.5 flex-1">
            <Skeleton width="60%" className="h-4" />
            <Skeleton width="35%" className="h-3" />
          </div>
        </div>
        <Skeleton width={48} className="h-6 rounded-md" />
      </div>
    ))}
  </div>
);

export { Skeleton, SkeletonCard, SkeletonStat, SkeletonChart, SkeletonList };
export default Skeleton;
