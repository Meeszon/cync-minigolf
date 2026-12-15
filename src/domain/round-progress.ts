import type { GameState, Round } from './types';

/** The furthest hole any ball has strokes on. */
function lastHolePlayed(game: GameState): number | null {
  let last: number | null = null;
  for (const score of game.scores) {
    for (const h of score.holes)
      if (h.strokes > 0 && (last === null || h.hole > last)) last = h.hole;
  }
  return last;
}

/** The hole being played; once the round is over, the last hole played; before it, the first. */
export function holeOnShow(game: GameState, round: Round): number {
  return (
    game.currentHole ??
    (game.status === 'ended' ? lastHolePlayed(game) : null) ??
    round.course.holes[0]?.number ??
    1
  );
}

/** The most holes any ball has finished. */
export function holesPlayed(game: GameState): number {
  return Math.max(0, ...game.scores.map((s) => s.holes.filter((h) => h.finish).length));
}
