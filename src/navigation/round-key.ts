import type { Round } from '@/domain';

const roundKeys = new WeakMap<Round['balls'], number>();
let lastKey = 0;

export function roundKey(round: Round): number {
  let key = roundKeys.get(round.balls);
  if (key === undefined) {
    key = ++lastKey;
    roundKeys.set(round.balls, key);
  }
  return key;
}
