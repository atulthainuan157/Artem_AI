import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'ai' | 'interactive' | 'flat';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', padding = 'md', children, ...props }, ref) => {
    const variants = {
      default:
        'bg-surface border border-border rounded-xl shadow-card transition-all duration-200 hover:border-border-strong hover:shadow-card-hover',
      ai: 'card-ai ai-glow rounded-xl',
      interactive:
        'card-interactive rounded-xl transition-all duration-200 hover:border-border-strong hover:-translate-y-0.5 hover:shadow-card-hover active:translate-y-0 active:scale-[0.99]',
      flat: 'bg-surface-soft border border-border/80 rounded-xl',
    };

    const paddings = {
      none: '',
      sm: 'p-4',
      md: 'p-5',
      lg: 'p-6',
    };

    return (
      <div
        ref={ref}
        className={cn(variants[variant], paddings[padding], className)}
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
  <h3 className={cn('text-heading-3 text-text-primary', className)} {...props}>
    {children}
  </h3>
);

export { Card, CardHeader, CardTitle };
export default Card;
