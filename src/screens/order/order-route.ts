// Where Order came from, what its nav shows and where its way back leads.

import type { NavCentre } from '@/components/nav/bottom-nav';
import { colorsOf, type GameState, type Round } from '@/domain';
import type { JoinStatus } from '@/round';
import { returnBallsView } from '@/screens/return-balls/return-balls-view';
import { roundView } from '@/screens/round/round-view';

/** None: from Join, or opened by a table's code. */
export type OrderOrigin = 'round' | 'returnBalls';

export const orderFrom = (from: OrderOrigin) => ({ pathname: '/order', params: { from } }) as const;

interface RoundNow {
  round: Round | null;
  game: GameState | null;
  enteredRound: boolean;
}

/** The nav's centre as the screen under Order has it. */
export function orderCentre({ round, game, enteredRound }: RoundNow, from?: string): NavCentre {
  if (!round || !game || !enteredRound) return { kind: 'join' };
  const over = from === 'returnBalls' || (from !== 'round' && game.status === 'ended');
  if (over) return { kind: 'roundOver', label: returnBallsView(game, round).navLabel };
  const { hole, holes } = roundView(game, round);
  return {
    kind: 'round',
    hole,
    holes,
    started: game.status !== 'notStarted',
    label: `Back to the round, hole ${hole}`,
  };
}

/** back: the screen under it; enter: a round joined meanwhile; leave: the desk closed the round. */
export type OrderExit = 'back' | 'join' | 'enter' | 'leave';

export function orderExit({
  under,
  status,
  ballsReturned,
}: {
  under: string | undefined;
  status: JoinStatus;
  ballsReturned: boolean;
}): OrderExit {
  if (status === 'idle' || status === 'wrongCode') return 'join';
  if (under === undefined || under === 'index') {
    if (status === 'joined') return 'enter';
    return under ? 'back' : 'join';
  }
  return under === 'return-balls' && ballsReturned ? 'leave' : 'back';
}

/** The print colour of whoever earned the round's coupon. */
export function couponPrint(round: Round | null, game: GameState | null): string | null {
  const earner = round?.balls.find((b) => b.id === game?.coupon?.ball);
  return earner ? colorsOf(earner.colorName).print : null;
}
