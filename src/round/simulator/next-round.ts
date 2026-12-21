import type { BallId, Player, RoundEvent } from '@/domain';

import type { PhoneId } from '../round-service';

export function carriedSeats(
  players: readonly Player[],
  claims: ReadonlyMap<BallId, PhoneId>,
): RoundEvent[] {
  const events: RoundEvent[] = [];
  for (const { ball, name, named } of players) {
    if (claims.has(ball)) events.push({ type: 'playerJoined', ball, seq: events.length + 1 });
    if (named) events.push({ type: 'playerNamed', ball, name, seq: events.length + 1 });
  }
  return events;
}
