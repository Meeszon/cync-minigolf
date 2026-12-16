import { useCallback, useEffect, useRef } from 'react';

function reducedDelay(ms: number): number {
  return ms >= 1000 ? 1000 : Math.min(ms, 60);
}

export function useTimeline(reduceMotion: boolean) {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const mounted = useRef(true);

  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const later = useCallback(
    (ms: number, step: () => void) => {
      // A caller that awaited something may come back after the screen has gone.
      if (!mounted.current) return;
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

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clear();
    };
  }, [clear]);

  return { later, clear };
}
