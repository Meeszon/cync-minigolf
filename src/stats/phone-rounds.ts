import type { BallId, GameState, Round } from '@/domain';

import { isOlderThanHistory } from './period';
import type { PhoneRound } from './types';

/** A join code seen again within this long is the same round (a score fixed after the end). */
const SAME_ROUND_MS = 12 * 60 * 60 * 1000;

interface Finished {
  round: Round;
  game: GameState;
  claimedBall: BallId | null;
  venueId: string;
  endedAt: number;
}

/** The round as Stats keeps it; null until every ball has finished the last hole. */
export function phoneRoundOf({
  round,
  game,
  claimedBall,
  venueId,
  endedAt,
}: Finished): PhoneRound | null {
  if (game.status !== 'ended') return null;
  return {
    id: `${venueId}:${round.joinCode}@${endedAt}`,
    venueId,
    joinCode: round.joinCode,
    endedAt,
    ...(round.course.id !== undefined && { courseId: round.course.id }),
    players: round.balls.map((ball) => ({
      name: game.players.find((p) => p.ball === ball.id)?.name ?? ball.colorName,
      color: ball.colorName,
      vsPar: game.scores.find((s) => s.ball === ball.id)?.vsPar ?? 0,
      holesInOne: game.holesInOne.filter((h) => h.ball === ball.id).length,
      ...(ball.id === claimedBall && { you: true }),
    })),
  };
}

/** Adds the round, or updates it in place when it is already kept; drops rounds past the month. */
export function keepRound(
  kept: readonly PhoneRound[],
  round: PhoneRound,
  now: number,
): PhoneRound[] {
  const same = kept.find(
    (r) =>
      r.venueId === round.venueId &&
      r.joinCode === round.joinCode &&
      round.endedAt - r.endedAt < SAME_ROUND_MS,
  );
  const next = same
    ? kept.map((r) => (r === same ? { ...round, id: same.id, endedAt: same.endedAt } : r))
    : [...kept, round];
  return next.filter((r) => !isOlderThanHistory(r.endedAt, now));
}

/** The latest kept round: your group. */
export function lastRound(rounds: readonly PhoneRound[]): PhoneRound | undefined {
  return rounds.reduce<PhoneRound | undefined>(
    (latest, r) => (!latest || r.endedAt > latest.endedAt ? r : latest),
    undefined,
  );
}
