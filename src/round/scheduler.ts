/** Time for the simulator, injected so tests run a whole round without waiting. */
export interface Scheduler {
  /** Milliseconds. */
  now(): number;
  /** Runs `callback` after `ms`. Returns a function that cancels it. */
  schedule(callback: () => void, ms: number): () => void;
}

export const systemScheduler: Scheduler = {
  now: () => Date.now(),
  schedule: (callback, ms) => {
    const handle = setTimeout(callback, ms);
    return () => clearTimeout(handle);
  },
};
