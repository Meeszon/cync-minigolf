import type { Scheduler } from '../scheduler';

interface Timer {
  at: number;
  order: number;
  callback: () => void;
}

/** A scheduler whose time only moves when a test calls `advance`. */
export function createManualScheduler(): Scheduler & {
  advance(ms: number): void;
  /** Runs timers until none is left (or `limit` have run). Returns how many ran. */
  runAll(limit?: number): number;
  pending(): number;
} {
  let now = 0;
  let order = 0;
  let timers: Timer[] = [];

  const next = () =>
    timers.reduce<Timer | null>(
      (first, t) =>
        !first || t.at < first.at || (t.at === first.at && t.order < first.order) ? t : first,
      null,
    );
  const fire = (timer: Timer) => {
    timers = timers.filter((t) => t !== timer);
    now = Math.max(now, timer.at);
    timer.callback();
  };

  return {
    now: () => now,
    schedule(callback, ms) {
      const timer = { at: now + Math.max(0, ms), order: order++, callback };
      timers.push(timer);
      return () => {
        timers = timers.filter((t) => t !== timer);
      };
    },
    advance(ms) {
      const until = now + ms;
      for (let t = next(); t && t.at <= until; t = next()) fire(t);
      now = until;
    },
    runAll(limit = 100_000) {
      let ran = 0;
      for (let t = next(); t && ran < limit; t = next(), ran++) fire(t);
      return ran;
    },
    pending: () => timers.length,
  };
}
