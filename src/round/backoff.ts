/** How long to wait between tries to reach the round again. In ms. */
export const RECONNECT = {
  first: 1000,
  max: 15_000,
  /** The device says it is online again: try soon rather than at the next step. */
  online: 300,
} as const;

/**
 * Doubles from `first` up to `max`; each wait is between half and all of its step, so phones that
 * lost the venue's wifi together don't all come back at the same moment.
 */
export function backoffDelay(attempt: number, random: () => number = Math.random): number {
  const step = Math.min(RECONNECT.max, RECONNECT.first * 2 ** Math.max(0, attempt - 1));
  return Math.round(step / 2 + (step / 2) * random());
}
