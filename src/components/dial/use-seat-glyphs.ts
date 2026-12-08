import { useCallback, useRef, useState } from 'react';

/**
 * The print each seat shows, and those waiting to show in turn. Each change starts a new batch; a
 * reveal from a stale one is ignored.
 */
export function useSeatGlyphs(seats: number) {
  const [shown, setShown] = useState<string[]>(() => Array(seats).fill('0'));
  const queues = useRef<string[][]>(Array.from({ length: seats }, () => []));
  const batches = useRef<number[]>(Array(seats).fill(0));

  const show = useCallback((seat: number, glyph: string) => {
    setShown((now) => (now[seat] === glyph ? now : now.map((g, i) => (i === seat ? glyph : g))));
  }, []);

  /** At once, dropping any that wait. */
  const showNow = useCallback(
    (seat: number, glyph: string) => {
      batches.current[seat] += 1;
      queues.current[seat] = [];
      show(seat, glyph);
    },
    [show],
  );

  /** Returns the batch to reveal them with. */
  const enqueue = useCallback((seat: number, glyphs: readonly string[]): number => {
    batches.current[seat] += 1;
    queues.current[seat] = [...glyphs];
    return batches.current[seat];
  }, []);

  /** The next one waiting; `all`: straight to the last. */
  const reveal = useCallback(
    (seat: number, batch: number, all: boolean) => {
      if (batch !== batches.current[seat]) return;
      const queue = queues.current[seat];
      const glyph = all ? queue.at(-1) : queue[0];
      if (glyph === undefined) return;
      queues.current[seat] = all ? [] : queue.slice(1);
      show(seat, glyph);
    },
    [show],
  );

  return { shown, showNow, enqueue, reveal };
}
