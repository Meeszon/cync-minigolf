import { cleanName, colorsOf, type Ball, type BallId, type Player } from '@/domain';

/** joined: claimed on another phone, only they name it; open: unclaimed, any phone names it. */
export type GroupRowKind = 'you' | 'joined' | 'open';

export interface GroupRow {
  ball: BallId;
  colorName: string;
  /** The logo color printed on it. */
  print: string;
  kind: GroupRowKind;
  /** The player's name: the typed one, or the ball's color. */
  name: string;
  /** Somebody typed a name. */
  named: boolean;
}

/** The rows of Your group: this phone's ball first, then the others in group order. */
export function groupRows(
  balls: readonly Ball[],
  players: readonly Player[],
  myBall: BallId | null,
): GroupRow[] {
  const rows = balls.map((ball): GroupRow => {
    const player = players.find((p) => p.ball === ball.id);
    const kind: GroupRowKind = ball.id === myBall ? 'you' : player?.claimed ? 'joined' : 'open';
    return {
      ball: ball.id,
      colorName: ball.colorName,
      print: colorsOf(ball.colorName).print,
      kind,
      name: player?.name ?? ball.colorName,
      named: player?.named ?? false,
    };
  });
  const mine = rows.filter((r) => r.kind === 'you');
  return [...mine, ...rows.filter((r) => r.kind !== 'you')];
}

/** What an open seat's field holds when nobody is typing in it. */
export function fieldValue(row: GroupRow): string {
  return row.named ? row.name : '';
}

/**
 * Whether your own row is a field, and whether an emptied field keeps its name (mid-round, so a
 * slip never renames a player to a colour on everyone's scoreboard).
 */
export interface NamingRules {
  you: boolean;
  keepOnEmpty: boolean;
}

export const ONBOARDING_NAMING: NamingRules = { you: false, keepOnEmpty: false };
export const ROUND_NAMING: NamingRules = { you: true, keepOnEmpty: true };

export function isNameField(row: GroupRow, rules: NamingRules = ONBOARDING_NAMING): boolean {
  return row.kind === 'open' || (rules.you && row.kind === 'you');
}

/** What leaving a name field does with what was typed. Two players may share a name. */
export type NameCommit = { type: 'keep' } | { type: 'send'; name: string };

export function commitName(
  typed: string,
  ball: BallId,
  rows: readonly GroupRow[],
  rules: NamingRules = ONBOARDING_NAMING,
): NameCommit {
  const row = rows.find((r) => r.ball === ball);
  if (!row || !isNameField(row, rules)) return { type: 'keep' };
  const name = cleanName(typed);
  if (name === fieldValue(row)) return { type: 'keep' };
  if (name === '' && rules.keepOnEmpty) return { type: 'keep' };
  return { type: 'send', name };
}

/** Where Return jumps: the next empty name field, or none. `typed` is what's in the fields. */
export function nextEmptySeat(
  rows: readonly GroupRow[],
  after: BallId,
  typed: Readonly<Record<BallId, string>>,
  rules: NamingRules = ONBOARDING_NAMING,
): BallId | null {
  const from = rows.findIndex((r) => r.ball === after);
  const next = rows
    .slice(from + 1)
    .find((r) => isNameField(r, rules) && cleanName(typed[r.ball] ?? fieldValue(r)) === '');
  return next?.ball ?? null;
}

export const GROUP_COPY = {
  title: 'Who’s playing?',
  line: 'Add a name to every open ball.',
  button: 'Join the round',
} as const;

export const GROUP_MESSAGES = {
  unreachable: "Couldn't reach the round. Check your connection and try again.",
} as const;

export function joinedTag(row: GroupRow): string {
  return row.named ? 'Joined' : 'Joining';
}

/** VoiceOver: an open seat's field. */
export function openSeatLabel(row: GroupRow): string {
  return `${row.colorName} ball, name (left empty, this player is called ${row.colorName})`;
}

/** VoiceOver: a name field, your own or an open seat's. */
export function seatFieldLabel(row: GroupRow): string {
  if (row.kind !== 'you') return openSeatLabel(row);
  return `${row.colorName} ball, your name (left empty, this player is called ${row.colorName})`;
}

export const GROUP_ROUND_COPY = {
  header: 'Your group',
  title: 'Who’s playing?',
  line: 'Tap a name to change it.',
  button: 'Back to the round',
  close: 'Back to the round',
  help: 'Adding or removing a player',
  helpTitle: 'Adding or removing a player?',
  helpBody:
    'Ask at the front desk. They add players to your round or take them out. Here you can change your own name and the names you added.',
  gotIt: 'Got it',
} as const;
