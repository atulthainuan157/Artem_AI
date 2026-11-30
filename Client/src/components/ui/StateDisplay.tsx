import React from 'react';
import { cn } from '@/lib/utils';
import { applyTilt3D, resetTilt3D } from '@/lib/tilt3d';
import { Inbox, AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './Button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action, className }) => (
  <div className={cn('flex flex-col items-center justify-center py-16 px-4 text-center', className)}>
    <div className="w-14 h-14 rounded-2xl bg-surface-soft flex items-center justify-center mb-4">
      {icon || <Inbox className="h-7 w-7 text-text-muted" />}
    </div>
    <h3 className="text-heading-3 text-text-primary mb-1.5">{title}</h3>
    {description && <p className="text-body text-text-secondary max-w-sm">{description}</p>}
    {action && (
      <Button variant="primary" size="md" onClick={action.onClick} className="mt-5">
        {action.label}
      </Button>
    )}
  </div>
);

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
  className,
}) => (
  <div className={cn('flex flex-col items-center justify-center py-16 px-4 text-center', className)}>
    <div className="w-14 h-14 rounded-2xl bg-error/10 flex items-center justify-center mb-4">
      <AlertTriangle className="h-7 w-7 text-error" />
    </div>
    <h3 className="text-heading-3 text-text-primary mb-1.5">{title}</h3>
    <p className="text-body text-text-secondary max-w-sm">{message}</p>
    {onRetry && (
      <Button variant="secondary" size="md" onClick={onRetry} leftIcon={<RefreshCw className="h-4 w-4" />} className="mt-5">
        Try Again
      </Button>
    )}
  </div>
);

interface LoadingStateProps {
  text?: string;
  className?: string;
}

const LoadingState: React.FC<LoadingStateProps> = ({ text = 'Loading...', className }) => (
  <div className={cn('flex flex-col items-center justify-center py-16 px-4 text-center', className)}>
    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary mb-4" />
    <p className="text-body text-text-secondary">{text}</p>
  </div>
);

type ScoreAccent = 'cobalt' | 'cyan' | 'emerald' | 'amber' | 'coral' | 'lime';

const scoreAccentStyles: Record<
  ScoreAccent,
  { bar: string; iconBox: string; valueCls: string }
> = {
  cobalt: {
    bar: 'bg-gradient-to-r from-cobalt to-accent',
    iconBox: 'bg-cobalt/15 text-accent border-cobalt/35',
    valueCls: 'text-accent',
  },
  cyan: {
    bar: 'bg-gradient-to-r from-cyan to-teal',
    iconBox: 'bg-cyan/15 text-cyan border-cyan/35',
    valueCls: 'text-cyan',
  },
  emerald: {
    bar: 'bg-gradient-to-r from-emerald to-lime-accent',
    iconBox: 'bg-emerald/15 text-emerald border-emerald/35',
    valueCls: 'text-emerald',
  },
  amber: {
    bar: 'bg-gradient-to-r from-amber-accent to-coral',
    iconBox: 'bg-amber-accent/15 text-amber-accent border-amber-accent/35',
    valueCls: 'text-amber-accent',
  },
  coral: {
    bar: 'bg-gradient-to-r from-coral to-amber-accent',
    iconBox: 'bg-coral/15 text-coral border-coral/35',
    valueCls: 'text-coral',
  },
  lime: {
    bar: 'bg-gradient-to-r from-lime-accent to-emerald',
    iconBox: 'bg-lime-accent/15 text-lime-accent border-lime-accent/35',
    valueCls: 'text-lime-accent',
  },
};

interface ScoreCardProps {
  label: string;
  value: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: { value: number; isPositive: boolean; label?: string };
  accent?: ScoreAccent;
  className?: string;
}

const ScoreCard: React.FC<ScoreCardProps> = ({
  label,
  value,
  subtitle,
  icon,
  trend,
  accent = 'cobalt',
  className,
}) => {
  const s = scoreAccentStyles[accent];
  const hasTilt = Boolean(className?.includes('interactive-lift'));
  return (
    <div
      className={cn(hasTilt ? 'card-interactive' : 'card-base', 'p-5 relative overflow-hidden', className)}
      onPointerMove={(e) => { if (hasTilt) applyTilt3D(e, 4.5); }}
      onPointerLeave={(e) => { if (hasTilt) resetTilt3D(e.currentTarget); }}
    >
      <div className={cn('absolute top-0 inset-x-0 h-[2px]', s.bar)} />
      <div className="flex items-start justify-between mb-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-text-secondary">
          {label}
        </span>
        {icon && (
          <span className={cn('badge-3d w-7 h-7 rounded-md border flex items-center justify-center shrink-0', s.iconBox)}>
            {icon}
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-2">
        <span className={cn('font-display text-heading-1 font-bold', s.valueCls)}>{value}</span>
        {trend && (
          <span className={cn(
            'text-caption font-semibold mb-0.5',
            trend.isPositive ? 'text-emerald' : 'text-error',
          )}>
            {trend.isPositive ? '↑' : '↓'} {trend.label || `${Math.abs(trend.value)}%`}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="text-caption text-text-muted mt-1 truncate">{subtitle}</p>
      )}
    </div>
  );
};

export { EmptyState, ErrorState, LoadingState, ScoreCard };
