export const RECONNECT = {
  first: 1000,
  max: 15_000,
  online: 300,
} as const;

// Jittered, so phones that lost the wifi together don't all retry at once.
export function backoffDelay(attempt: number, random: () => number = Math.random): number {
  const step = Math.min(RECONNECT.max, RECONNECT.first * 2 ** Math.max(0, attempt - 1));
  return Math.round(step / 2 + (step / 2) * random());
}
