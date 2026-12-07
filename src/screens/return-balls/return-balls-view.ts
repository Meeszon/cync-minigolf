import { colorsOf, type BallId, type GameState, type Round } from '@/domain';

import { RETURN_BALLS } from './return-balls-layout';

export interface ReturnBallsView {
  balls: { ball: BallId; print: string }[];
  ballSize: number;
  /** How far each ball tucks under the one before it. */
  overlap: number;
  line: string;
  ballsLabel: string;
  navLabel: string;
}

const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];

export function returnBallsView(game: GameState, round: Round): ReturnBallsView {
  const count = round.balls.length;
  const ballSize = count <= 4 ? RETURN_BALLS.ball : RETURN_BALLS.ballCrowded;
  const which = count === 2 ? 'both' : `all ${COUNT_WORDS[count] ?? count}`;
  const holes = round.course.holes.length;
  const played = Math.max(0, ...game.scores.map((s) => s.holes.filter((h) => h.finish).length));
  return {
    balls: round.balls.map((b) => ({ ball: b.id, print: colorsOf(b.colorName).print })),
    ballSize,
    overlap: Math.round(ballSize * RETURN_BALLS.overlap),
    line: `Don’t forget to bring ${which} back to the front desk before you leave.`,
    ballsLabel: `${count} balls to hand in: ${round.balls.map((b) => b.colorName).join(', ')}`,
    navLabel: `Your round, ${played} of ${holes} holes played`,
  };
}
