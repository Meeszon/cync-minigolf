import type { RoundEvent } from './types';

export function nextRoundOf(events: readonly RoundEvent[]): string | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i];
    if (event.type === 'nextRoundStarted') return event.round;
  }
  return null;
}
