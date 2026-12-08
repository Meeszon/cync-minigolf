// What Order's nav shows, and whose colour its coupon is.

import type { NavCentre } from '@/components/nav/bottom-nav';
import { colorsOf, type GameState, type Round } from '@/domain';
import { returnBallsView } from '@/screens/return-balls/return-balls-view';
import { roundView } from '@/screens/round/round-view';

interface RoundNow {
  round: Round | null;
  game: GameState | null;
  enteredRound: boolean;
}

/** The nav's centre as the screen under Order has it. */
export function orderCentre({ round, game, enteredRound }: RoundNow): NavCentre {
  if (!round || !game || !enteredRound) return { kind: 'join' };
  if (game.status === 'ended') {
    return { kind: 'roundOver', label: returnBallsView(game, round).navLabel };
  }
  const { hole, holes } = roundView(game, round);
  return {
    kind: 'round',
    hole,
    holes,
    started: game.status !== 'notStarted',
    label: `Back to the round, hole ${hole}`,
  };
}

/** The print colour of whoever earned the round's coupon. */
export function couponPrint(round: Round | null, game: GameState | null): string | null {
  const earner = round?.balls.find((b) => b.id === game?.coupon?.ball);
  return earner ? colorsOf(earner.colorName).print : null;
}
