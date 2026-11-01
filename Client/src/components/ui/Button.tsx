import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gradient' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, leftIcon, rightIcon, children, disabled, ...props }, ref) => {
    const variants = {
      primary:
        'bg-primary text-white hover:bg-primary-hover active:bg-primary-hover shadow-soft hover:shadow-glow-sm border border-transparent',
      secondary:
        'bg-surface border border-border text-text-primary hover:bg-surface-hover hover:border-border-strong',
      ghost:
        'text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-transparent',
      danger:
        'bg-error text-white hover:opacity-90 hover:shadow-lg border border-transparent',
      gradient:
        'bg-primary text-white hover:bg-primary-hover shadow-soft border border-transparent',
      outline:
        'bg-transparent border border-border-strong text-text-primary hover:bg-surface-hover hover:border-primary/50',
    };

    const sizes = {
      sm: 'h-8 px-3 text-body-sm gap-1.5 rounded-md font-medium',
      md: 'h-10 px-4 text-body gap-2 rounded-lg font-medium',
      lg: 'h-12 px-6 text-body-lg gap-2.5 rounded-lg font-semibold',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-200 ease-spring',
          'hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none disabled:transform-none select-none',
          variants[variant],
          sizes[size],
          className,
        )}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
        ) : leftIcon ? (
          <span className="shrink-0 transition-transform duration-200">{leftIcon}</span>
        ) : null}
        {children}
        {rightIcon && !isLoading && <span className="shrink-0 transition-transform duration-200">{rightIcon}</span>}
      </button>
    );
  },
);

Button.displayName = 'Button';
export default Button;

