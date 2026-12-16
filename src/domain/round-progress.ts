import type { GameState, Round } from './types';

function lastHolePlayed(game: GameState): number | null {
  let last: number | null = null;
  for (const score of game.scores) {
    for (const h of score.holes)
      if (h.strokes > 0 && (last === null || h.hole > last)) last = h.hole;
  }
  return last;
}

export function holeOnShow(game: GameState, round: Round): number {
  return (
    game.currentHole ??
    (game.status === 'ended' ? lastHolePlayed(game) : null) ??
    round.course.holes[0]?.number ??
    1
  );
}

export function holesPlayed(game: GameState): number {
  return Math.max(0, ...game.scores.map((s) => s.holes.filter((h) => h.finish).length));
}
