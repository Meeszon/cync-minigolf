import type { BallId, Player } from '@/domain';

/** `pick` is Pick your ball through Your group; `round` is Round not started through Fix a score. */
export type StripScreen =
  'join' | 'pick' | 'round' | 'group' | 'results' | 'returnBalls' | 'dev' | 'other';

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
    case '/return-balls':
      return 'returnBalls';
    default:
      return 'other';
  }
}

/** The claimed ball, else the first open seat. */
export function seatToTake(players: readonly Player[], claimed: BallId | null): BallId | null {
  if (claimed) return claimed;
  return players.find((p) => !p.claimed)?.ball ?? null;
}

export const DEV_NAMES = ['Dev', 'Alex', 'Sam', 'Robin', 'Jesse', 'Tyler'];

export function namesToFill(players: readonly Player[]): { ball: BallId; name: string }[] {
  const used = new Set(players.filter((p) => p.named).map((p) => p.name));
  const free = DEV_NAMES.filter((n) => !used.has(n));
  return players
    .filter((p) => !p.named)
    .map((p, i) => ({ ball: p.ball, name: free[i] ?? `Player ${i + 1}` }));
}
