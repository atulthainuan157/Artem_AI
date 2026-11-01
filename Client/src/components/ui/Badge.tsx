import React from 'react';
import { cn } from '@/lib/utils';
import { Sparkles } from 'lucide-react';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'ai' | 'outline';
  size?: 'sm' | 'md';
  dot?: boolean;
}

const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'sm',
  dot = false,
  children,
  ...props
}) => {
  const variants = {
    default: 'bg-surface-soft text-text-secondary border border-border',
    success: 'bg-success/15 text-success border border-success/30',
    warning: 'bg-warning/15 text-warning border border-warning/30',
    error: 'bg-error/15 text-error border border-error/30',
    info: 'bg-info/15 text-info border border-info/30',
    ai: 'bg-primary/15 text-primary border border-primary/30',
    outline: 'bg-transparent text-text-secondary border border-border-strong',
  };

  const dotColors = {
    default: 'bg-text-muted',
    success: 'bg-success',
    warning: 'bg-warning',
    error: 'bg-error',
    info: 'bg-info',
    ai: 'bg-primary',
    outline: 'bg-text-secondary',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-caption tracking-tight gap-1.5',
    md: 'px-2.5 py-1 text-body-sm tracking-tight gap-1.5',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-md whitespace-nowrap transition-colors select-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColors[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
};

const AIBadge: React.FC<{ className?: string }> = ({ className }) => (
  <Badge variant="ai" className={cn('gap-1', className)}>
    <Sparkles className="w-3 h-3 text-primary" /> AI
  </Badge>
);

const DifficultyBadge: React.FC<{ difficulty: string; className?: string }> = ({ difficulty, className }) => {
  const variant = difficulty === 'Easy' ? 'success' : difficulty === 'Medium' ? 'warning' : difficulty === 'Hard' ? 'error' : 'default';
  return <Badge variant={variant} className={className}>{difficulty}</Badge>;
};

export { Badge, AIBadge, DifficultyBadge };
export default Badge;
