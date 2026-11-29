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
        'bg-cobalt text-white hover:bg-primary-hover active:bg-primary-hover border border-cobalt',
      secondary:
        'bg-surface-soft border border-border-strong text-text-primary hover:bg-surface-hover',
      ghost:
        'text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-transparent',
      danger:
        'bg-[#DC2626] hover:bg-[#B91C1C] active:bg-[#991B1B] text-white border border-[#DC2626] shadow-soft',
      gradient:
        'bg-text-primary text-background hover:opacity-90 border border-text-primary font-semibold',
      outline:
        'bg-transparent border border-border-strong text-text-primary hover:bg-surface-hover hover:border-text-primary/50',
    };

    const sizes = {
      sm: 'h-8 px-3 text-body-sm gap-1.5 rounded-md font-medium',
      md: 'h-10 px-4 text-body gap-2 rounded-md font-medium',
      lg: 'h-12 px-6 text-body-lg gap-2.5 rounded-md font-semibold',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-200 ease-spring',
          'hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'disabled:opacity-65 disabled:cursor-not-allowed disabled:pointer-events-none disabled:transform-none select-none',
          sizes[size],
          variants[variant],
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

