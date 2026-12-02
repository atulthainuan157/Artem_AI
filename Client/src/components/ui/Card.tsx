import React from 'react';
import { cn } from '@/lib/utils';
import { applyTilt3D, resetTilt3D } from '@/lib/tilt3d';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'ai' | 'interactive' | 'flat';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', padding = 'md', children, onPointerMove, onPointerLeave, ...props }, ref) => {
    const variants = {
      default:
        'card-base transition-colors duration-150 hover:border-border-strong',
      ai: 'card-ai card-4d-rim ai-glow rounded-md',
      interactive:
        'card-interactive transition-colors duration-150 hover:border-border-strong',
      flat: 'bg-surface-soft border border-border rounded-md',
    };

    const paddings = {
      none: '',
      sm: 'p-4',
      md: 'p-5',
      lg: 'p-6',
    };

    const hasTilt = variant === 'interactive' || Boolean(className?.includes('interactive-lift'));

    return (
      <div
        ref={ref}
        className={cn(variants[variant], paddings[padding], className)}
        onPointerMove={(e) => {
          if (hasTilt) applyTilt3D(e, 4.5);
          onPointerMove?.(e);
        }}
        onPointerLeave={(e) => {
          if (hasTilt) resetTilt3D(e.currentTarget);
          onPointerLeave?.(e);
        }}
        {...props}
      >
        {children}
      </div>
    );
  },
);

Card.displayName = 'Card';

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

const CardHeader: React.FC<CardHeaderProps> = ({ className, children, ...props }) => (
  <div className={cn('flex items-center justify-between mb-4', className)} {...props}>
    {children}
  </div>
);

interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}

const CardTitle: React.FC<CardTitleProps> = ({ className, children, ...props }) => (
  <h3 className={cn('font-display text-heading-3 font-bold text-text-primary', className)} {...props}>
    {children}
  </h3>
);

export { Card, CardHeader, CardTitle };
export default Card;
