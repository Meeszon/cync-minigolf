import type { Round } from '@/domain';

const roundKeys = new WeakMap<Round['balls'], { id: string; key: number }>();
let lastKey = 0;

export function roundKey(round: Round): number {
  const known = roundKeys.get(round.balls);
  if (known?.id === round.id) return known.key;
  const key = ++lastKey;
  roundKeys.set(round.balls, { id: round.id, key });
  return key;
}
