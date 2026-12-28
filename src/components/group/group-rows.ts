import { cleanName, colorsOf, nameProblem, type Ball, type BallId, type Player } from '@/domain';

type GroupRowKind = 'you' | 'joined' | 'open';

export interface GroupRow {
  ball: BallId;
  colorName: string;
  print: string;
  kind: GroupRowKind;
  name: string;
  named: boolean;
}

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

export function fieldValue(row: GroupRow): string {
  return row.named ? row.name : '';
}

export interface NamingRules {
  you: boolean;
  tooShort: 'refuse' | 'keepOld';
}

export const ONBOARDING_NAMING: NamingRules = { you: false, tooShort: 'refuse' };
export const ROUND_NAMING: NamingRules = { you: true, tooShort: 'keepOld' };

export function isNameField(row: GroupRow, rules: NamingRules = ONBOARDING_NAMING): boolean {
  return row.kind === 'open' || (rules.you && row.kind === 'you');
}

export type NameCommit = { type: 'keep' } | { type: 'refuse' } | { type: 'send'; name: string };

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
  if (nameProblem(name) === 'tooShort') {
    return { type: rules.tooShort === 'refuse' ? 'refuse' : 'keep' };
  }
  return { type: 'send', name };
}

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

export interface GroupListCopy {
  title: string;
  line: string;
  list: string;
  you: string;
  joinedTag: (named: boolean) => string;
  fieldLabel: (colorName: string, yours: boolean) => string;
}
