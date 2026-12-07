// DEV TOOL: which dev strip actions a screen gets, and the small choices behind them. Pure.

import type { BallId, Player } from '@/domain';

/**
 * - join: Join a round.
 * - pick: Pick your ball, Your name and Your group (one screen).
 * - round: Round not started, In round, Scores, Fix a score (one screen).
 * - group: Your group during the round.
 * - results: Results.
 * - dev: the dev panel and the ball spike (the strip stays away).
 * - other: anything else (only the actions every screen gets).
 */
export type StripScreen = 'join' | 'pick' | 'round' | 'group' | 'results' | 'dev' | 'other';

export function stripScreen(pathname: string): StripScreen {
  if (pathname === '/' || pathname === '') return 'join';
  if (pathname.startsWith('/dev')) return 'dev';
  switch (pathname) {
    case '/pick-ball':
      return 'pick';
    case '/round':
      return 'round';
    case '/group':
      return 'group';
    case '/results':
      return 'results';
    default:
      return 'other';
  }
}

/** The ball this phone plays: the one it claimed, else the first open seat (or null: none). */
export function seatToTake(players: readonly Player[], claimed: BallId | null): BallId | null {
  if (claimed) return claimed;
  return players.find((p) => !p.claimed)?.ball ?? null;
}

/** Names the dev strip types for players nobody has named yet. */
export const DEV_NAMES = ['Dev', 'Alex', 'Sam', 'Robin', 'Jesse', 'Tyler'];

/**
 * Names for the balls nobody has typed a name for (this phone's own included), each one not yet
 * in use.
 */
export function namesToFill(players: readonly Player[]): { ball: BallId; name: string }[] {
  const used = new Set(players.filter((p) => p.named).map((p) => p.name));
  const free = DEV_NAMES.filter((n) => !used.has(n));
  return players
    .filter((p) => !p.named)
    .map((p, i) => ({ ball: p.ball, name: free[i] ?? `Player ${i + 1}` }));
}
