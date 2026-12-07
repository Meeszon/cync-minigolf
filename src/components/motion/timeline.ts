import { useCallback, useEffect, useRef } from 'react';

/** Under reduced motion the order of things stays but nothing lingers. */
export function reducedDelay(ms: number): number {
  return ms >= 1000 ? 1000 : Math.min(ms, 60);
}

/** Timed steps, dropped on unmount or `clear`, so a sequence never runs on a screen that is gone. */
export function useTimeline(reduceMotion: boolean) {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const later = useCallback(
    (ms: number, step: () => void) => {
      const timer = setTimeout(
        () => {
          timers.current = timers.current.filter((t) => t !== timer);
          step();
        },
        reduceMotion ? reducedDelay(ms) : ms,
      );
      timers.current.push(timer);
    },
    [reduceMotion],
  );

  useEffect(() => clear, [clear]);

  return { later, clear };
}
