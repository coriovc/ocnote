import React, { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../context/FlowContext';

interface AnimatedNumberProps {
  value: number;
  currency: string;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({ value, currency, className }) => {
  const [displayValue, setDisplayValue] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const start = currentRef.current;
    const end = value;
    if (start === end) return;

    const duration = 380;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = start + (end - start) * eased;
      currentRef.current = next;
      setDisplayValue(progress < 1 ? Math.round(next * 100) / 100 : end);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = end;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <span className={className}>{formatMoney(displayValue, currency)}</span>;
};
