import { colorsOf } from './ball-colors';
import { initialOf } from './player-name';
import type { BallId, GameState, Round } from './types';

export interface ResultsPlayer {
  ball: BallId;
  name: string;
  initial: string;
  fill: string;
  place: number;
  total: number;
  vsPar: number;
  you: boolean;
}

export function resultsPlayers(game: GameState, round: Round, you: BallId | null): ResultsPlayer[] {
  return game.ranking.map((entry) => {
    const name = game.players.find((p) => p.ball === entry.ball)?.name ?? '';
    const colorName = round.balls.find((b) => b.id === entry.ball)?.colorName ?? '';
    return {
      ball: entry.ball,
      name,
      initial: initialOf(name),
      fill: colorsOf(colorName).fill,
      place: entry.rank,
      total: entry.total,
      vsPar: entry.vsPar,
      you: entry.ball === you,
    };
  });
}

/** Who won: one player, or a tie for first. */
type ResultsOutcome = { kind: 'winner'; name: string } | { kind: 'tie' };

export function outcomeOf(players: readonly ResultsPlayer[]): ResultsOutcome {
  const winners = players.filter((p) => p.place === 1);
  return winners.length === 1 ? { kind: 'winner', name: winners[0].name } : { kind: 'tie' };
}
