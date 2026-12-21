import { t } from '@/copy';
import {
  outcomeOf,
  resultsPlayers,
  type BallId,
  type GameState,
  type ResultsPlayer,
  type Round,
  type ScoreField,
} from '@/domain';

import { leaderboardOf, type LeaderboardView } from './leaderboard/leaderboard-view';
import { podiumOf, type PodiumView } from './podium/podium-view';
import { raceOf, type RaceView } from './race/race-view';

interface ResultsView {
  players: ResultsPlayer[];
  headline: string;
  podium: PodiumView;
  race: RaceView;
  leaderboard: LeaderboardView | null;
}

export function resultsView(
  game: GameState,
  round: Round,
  options: { you: BallId | null; field: ScoreField | null; podiumFit?: number },
): ResultsView {
  const players = resultsPlayers(game, round, options.you);
  return {
    players,
    headline: t().results.headline(outcomeOf(players)),
    podium: podiumOf(players, options.podiumFit ?? 0),
    race: raceOf(game, players),
    leaderboard: options.field ? leaderboardOf(options.field, players) : null,
  };
}

export function homeTarget(
  game: GameState,
  nextRound: string | null,
): 'join' | 'nextRound' | 'returnBalls' {
  if (game.ballsReturned) return 'join';
  return nextRound ? 'nextRound' : 'returnBalls';
}
