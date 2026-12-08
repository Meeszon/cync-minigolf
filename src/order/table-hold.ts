// A table holds until this phone's ball is on its next tee.

import type { BallId, RoundEvent } from '@/domain';

import type { RoundStanding, TableMark } from './types';

export const NO_STANDING: RoundStanding = { joinCode: null, holes: {} };

interface RoundSoFar {
  joinCode: string | null;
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

/** One ball's hole, or the group's for a phone without a ball; 0 before the first tee. */
const holeOf = (holes: Readonly<Record<BallId, number>>, ball: BallId | null): number =>
  ball === null ? Math.max(0, ...Object.values(holes)) : (holes[ball] ?? 0);

export const standingOf = ({ joinCode, events }: RoundSoFar): RoundStanding =>
  joinCode === null || events.length === 0
    ? NO_STANDING
    : { joinCode, holes: furthest(events, SENSED) };

/** The mark to go on with, or null once the table is let go. */
export function holdTable(
  mark: TableMark,
  round: RoundSoFar & { claimedBall: BallId | null },
): TableMark | null {
  const { joinCode, events, claimedBall } = round;
  if (joinCode === null || events.length === 0) return mark;
  // The first events of a round new to the mark are a replay: they say where it stands, no more.
  if (mark.joinCode !== joinCode) return { ...mark, ...standingOf(round) };
  const onTee = holeOf(furthest(events, ['ballAtTee']), claimedBall);
  return onTee > holeOf(mark.holes, claimedBall) ? null : mark;
}
