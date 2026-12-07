import type { Round } from '@/domain';

const roundKeys = new WeakMap<Round, number>();
let lastKey = 0;

/** A number per round joined, so a new round (the dev panel) gets a fresh screen. */
export function roundKey(round: Round): number {
  let key = roundKeys.get(round);
  if (key === undefined) {
    key = ++lastKey;
    roundKeys.set(round, key);
  }
  return key;
}
