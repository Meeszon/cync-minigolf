import type { Round } from '@/domain';

const roundKeys = new WeakMap<Round['balls'], number>();
let lastKey = 0;

/**
 * A number per round joined, so a new round (the dev panel) gets a fresh screen. Keyed by its
 * balls: a round moving to another course keeps its screen.
 */
export function roundKey(round: Round): number {
  let key = roundKeys.get(round.balls);
  if (key === undefined) {
    key = ++lastKey;
    roundKeys.set(round.balls, key);
  }
  return key;
}
