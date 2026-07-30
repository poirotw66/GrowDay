import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../utils/motion';

/**
 * Animates a whole number from its previous value to the next one, so stats
 * visibly climb after a check-in instead of silently swapping.
 *
 * Under reduced motion the duration collapses to zero and the first frame lands
 * on the final value — no separate code path, no jump.
 */
export function useCountUp(target: number, duration = 650): number {
  const [display, setDisplay] = useState(target);
  const fromRef = useRef(target);
  const frameRef = useRef(0);

  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;

    const totalMs = prefersReducedMotion() ? 0 : duration;
    let start: number | null = null;

    const step = (now: number) => {
      if (start === null) start = now;
      const elapsed = now - start;
      const progress = totalMs <= 0 ? 1 : Math.min(1, elapsed / totalMs);
      // Ease out so the last few digits settle rather than snap.
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (target - from) * eased));

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        fromRef.current = target;
      }
    };

    frameRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameRef.current);
  }, [target, duration]);

  return display;
}

export default useCountUp;
