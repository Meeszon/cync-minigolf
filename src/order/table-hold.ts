import type { BallId, Round, RoundEvent } from '@/domain';

import type { RoundStanding, TableMark } from './types';

export const NO_STANDING: RoundStanding = { roundId: null, holes: {} };

interface RoundSoFar {
  round: Pick<Round, 'id'> | null;
  events: readonly RoundEvent[];
}

const SENSED = ['ballAtTee', 'stroke', 'ballHoled'] as const;

function furthest(
  events: readonly RoundEvent[],
  types: readonly RoundEvent['type'][],
): Record<BallId, number> {
  const holes: Record<BallId, number> = {};
  for (const event of events) {
    if (!('hole' in event) || !types.includes(event.type)) continue;
    holes[event.ball] = Math.max(holes[event.ball] ?? 0, event.hole);
  }
  return holes;
}

const holeOf = (holes: Readonly<Record<BallId, number>>, ball: BallId | null): number =>
  ball === null ? Math.max(0, ...Object.values(holes)) : (holes[ball] ?? 0);

export const standingOf = ({ round, events }: RoundSoFar): RoundStanding =>
  round === null || events.length === 0
    ? NO_STANDING
    : { roundId: round.id, holes: furthest(events, SENSED) };

export function holdTable(
  mark: TableMark,
  round: RoundSoFar & { claimedBall: BallId | null },
): TableMark | null {
  const { events, claimedBall } = round;
  if (round.round === null || events.length === 0) return mark;
  if (mark.roundId !== round.round.id) return { ...mark, ...standingOf(round) };
  const onTee = holeOf(furthest(events, ['ballAtTee']), claimedBall);
  return onTee > holeOf(mark.holes, claimedBall) ? null : mark;
}
