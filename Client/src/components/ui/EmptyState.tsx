import React from 'react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { fadeUp } from '@/lib/motion';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => {
  return (
    <motion.div
      variants={fadeUp}
      initial="initial"
      animate="animate"
      className={cn(
        'flex flex-col items-center justify-center text-center p-8 sm:p-12',
        'border border-dashed border-border rounded-xl bg-surface/40',
        className,
      )}
    >
      {icon && (
        <div className="w-12 h-12 rounded-xl bg-surface-soft border border-border flex items-center justify-center text-text-muted mb-4 shadow-soft">
          {icon}
        </div>
      )}
      <h3 className="text-body-lg font-semibold text-text-primary tracking-tight">{title}</h3>
      {description && (
        <p className="text-body-sm text-text-secondary mt-1.5 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
};

export default EmptyState;

