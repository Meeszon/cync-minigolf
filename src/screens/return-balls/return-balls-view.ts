import { t } from '@/copy';
import { colorsOf, type BallId, type GameState, type Round } from '@/domain';
import { roundOverLabel } from '@/navigation/page-centre';

import { RETURN_BALLS } from './return-balls-layout';

interface ReturnBallsView {
  balls: { ball: BallId; print: string }[];
  ballSize: number;
  /** How far each ball tucks under the one before it. */
  overlap: number;
  line: string;
  ballsLabel: string;
  navLabel: string;
}

export function returnBallsView(game: GameState, round: Round): ReturnBallsView {
  const count = round.balls.length;
  const ballSize = count <= 4 ? RETURN_BALLS.ball : RETURN_BALLS.ballCrowded;
  const words = t().returnBalls;
  return {
    balls: round.balls.map((b) => ({ ball: b.id, print: colorsOf(b.colorName).print })),
    ballSize,
    overlap: Math.round(ballSize * RETURN_BALLS.overlap),
    line: words.line(count),
    ballsLabel: words.ballsLabel(
      count,
      round.balls.map((b) => b.colorName),
    ),
    navLabel: roundOverLabel(game, round),
  };
}
