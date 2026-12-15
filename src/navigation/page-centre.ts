import { t } from '@/copy';
import type { NavCentre } from '@/components/nav/bottom-nav';
import { holeOnShow, holesPlayed, type GameState, type Round } from '@/domain';

interface RoundNow {
  round: Round | null;
  game: GameState | null;
  enteredRound: boolean;
}

/** The flag's label once the round is over. */
export function roundOverLabel(game: GameState, round: Round): string {
  return t().nav.roundOver(holesPlayed(game), round.course.holes.length);
}

/** The nav's centre on a page over a screen (Order, Stats): that screen's, leading back to it. */
export function pageCentre({ round, game, enteredRound }: RoundNow): NavCentre {
  if (!round || !game || !enteredRound) return { kind: 'join' };
  if (game.status === 'ended') {
    return { kind: 'roundOver', label: roundOverLabel(game, round) };
  }
  const hole = holeOnShow(game, round);
  return {
    kind: 'round',
    hole,
    holes: round.course.holes.length,
    started: game.status !== 'notStarted',
    label: t().nav.backToRound(hole),
  };
}
