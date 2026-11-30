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
    success: 'bg-emerald/15 text-emerald border border-emerald/35',
    warning: 'bg-amber-accent/15 text-amber-accent border border-amber-accent/35',
    error: 'bg-coral/15 text-coral border border-coral/35',
    info: 'bg-cyan/15 text-cyan border border-cyan/35',
    ai: 'bg-gradient-to-r from-cobalt/20 to-cyan/20 text-cyan border border-cyan/35 font-mono tracking-[0.05em]',
    outline: 'bg-transparent text-text-secondary border border-border-strong',
  };

  const dotColors = {
    default: 'bg-text-muted',
    success: 'bg-emerald',
    warning: 'bg-amber-accent',
    error: 'bg-coral',
    info: 'bg-cyan',
    ai: 'bg-lime-accent',
    outline: 'bg-text-secondary',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-caption tracking-tight gap-1.5',
    md: 'px-2.5 py-1 text-body-sm tracking-tight gap-1.5',
  };

  return (
    <span
      className={cn(
        'badge-3d inline-flex items-center font-medium rounded-md whitespace-nowrap transition-colors select-none',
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
    <Sparkles className="w-3 h-3 text-accent" /> AI
  </Badge>
);

const DifficultyBadge: React.FC<{ difficulty: string; className?: string }> = ({ difficulty, className }) => {
  const variant = difficulty === 'Easy' ? 'success' : difficulty === 'Medium' ? 'warning' : difficulty === 'Hard' ? 'error' : 'default';
  return <Badge variant={variant} className={className}>{difficulty}</Badge>;
};

export { Badge, AIBadge, DifficultyBadge };
export default Badge;
