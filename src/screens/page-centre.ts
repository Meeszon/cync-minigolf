import type { NavCentre } from '@/components/nav/bottom-nav';
import type { GameState, Round } from '@/domain';
import { returnBallsView } from '@/screens/return-balls/return-balls-view';
import { roundView } from '@/screens/round/round-view';

interface RoundNow {
  round: Round | null;
  game: GameState | null;
  enteredRound: boolean;
}

/** The nav's centre on a page over a screen (Order, Stats): that screen's, leading back to it. */
export function pageCentre({ round, game, enteredRound }: RoundNow): NavCentre {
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
