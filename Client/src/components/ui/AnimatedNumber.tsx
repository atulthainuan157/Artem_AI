import React, { useEffect, useState, useRef } from 'react';
import { isReducedMotion } from '@/lib/motion';

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  duration = 0.8,
  prefix = '',
  suffix = '',
  decimals = 0,
  className,
}) => {
  const [displayValue, setDisplayValue] = useState<number>(() =>
    isReducedMotion() ? value : 0,
  );
  const startTimestamp = useRef<number | null>(null);
  const currentValue = useRef(displayValue);
  const targetValue = useRef<number>(value);

  useEffect(() => {
    targetValue.current = value;
    if (isReducedMotion() || duration <= 0) {
      currentValue.current = value;
      setDisplayValue(value);
      return;
    }

    const startValue = currentValue.current;
    startTimestamp.current = null;

    let rafId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp.current) startTimestamp.current = timestamp;
      const elapsed = (timestamp - startTimestamp.current) / 1000;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (targetValue.current - startValue) * easeProgress;

      currentValue.current = current;
      setDisplayValue(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayValue(targetValue.current);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  const formatted =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : Math.round(displayValue).toLocaleString();

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

export default AnimatedNumber;

