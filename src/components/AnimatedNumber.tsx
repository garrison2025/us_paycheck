import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  format: (value: number) => string;
  duration?: number;
  className?: string;
  'data-testid'?: string;
}

/**
 * SSR-safe precision numeric counter.
 * Renders the exact target value on SSR and initial hydration frame (zero hydration mismatch),
 * then smoothly eases numeric transitions on client-side updates via requestAnimationFrame.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  format,
  duration = 190,
  className,
  'data-testid': testId,
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const currentRef = useRef<number>(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startValue = currentRef.current;
    if (!Number.isFinite(value) || Math.abs(value - startValue) < 0.0001) {
      currentRef.current = value;
      setDisplayValue(value);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || duration <= 0) {
      currentRef.current = value;
      setDisplayValue(value);
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const startTime = performance.now();
    const delta = value - startValue;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Expo-like cubic ease-out for crisp settling
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = progress >= 1 ? value : startValue + delta * eased;
      currentRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [value, duration]);

  return (
    <span className={className} data-testid={testId}>
      {format(displayValue)}
    </span>
  );
};
