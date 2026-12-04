import { useCallback, useEffect, useRef } from 'react';

/**
 * The delay a step waits under reduced motion: the walkthrough cuts each wait to 60 ms, and long
 * holds (a second or more) to one second, so the order of things stays but nothing lingers.
 */
export function reducedDelay(ms: number): number {
  return ms >= 1000 ? 1000 : Math.min(ms, 60);
}

/**
 * Timed steps of a sequence (the walkthrough's `later`). Every step is dropped when the
 * component unmounts or `clear` is called, so a sequence never runs on a screen that is gone.
 */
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
