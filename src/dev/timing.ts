// DEV TOOL: how long a piece of setup takes, in the Metro log ("[timing] …"). Silent in production.

/** Runs `work` and, in development, logs how long it took. */
export function devTime<T>(label: string, work: () => T): T {
  if (!__DEV__) return work();
  const started = Date.now();
  const result = work();
  console.log(`[timing] ${label}: ${Date.now() - started} ms`);
  return result;
}
