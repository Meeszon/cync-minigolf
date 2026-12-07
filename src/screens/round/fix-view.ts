// What Fix a score shows, worked out from the game state and the fixes typed so far (the draft).
// Nothing here counts: every score comes from `gameState` (src/domain). The draft only holds the
// numbers a player has set with − and + until Done sends them; then they come back as events.

import { initialOf } from '@/components/ball/initial';
import { colorsOf, type BallId, type GameState, type HoleScore, type Round } from '@/domain';

import { lastHolePlayed } from './round-view';

/** The strokes a player has set, per ball and hole (`draftKey`), not sent yet. */
export type FixDraft = Readonly<Record<string, number>>;

export function draftKey(ball: BallId, hole: number): string {
  return `${ball}@${hole}`;
}

/** What a ball's score on a hole can be fixed to. */
export interface FixLimits {
  editable: boolean;
  min: number;
  max: number;
}

/** One player's stepper on the hole being fixed. */
export interface FixCell {
  ball: BallId;
  name: string;
  initial: string;
  /** The ball's fill colour, for its dot. */
  color: string;
  /** What the stepper shows: the draft if there is one, else the game's; null for a dash. */
  strokes: number | null;
  /** The number − and + start from (0 for a dash). */
  value: number;
  limits: FixLimits;
  /** The small dot: a score a phone fixed, or one changed here and not sent yet. */
  changed: boolean;
  /** What VoiceOver reads for the stepper. */
  accessibilityLabel: string;
}

export interface FixView {
  /** The hole being fixed. */
  hole: number;
  /** ‹ and ›: the holes that can be fixed run from the first to the hole being played. */
  canPrevious: boolean;
  canNext: boolean;
  /** In the hole's turn order, as the list. */
  cells: FixCell[];
  /** Something on this hole has been changed here: "Undo changes on hole N" shows. */
  canUndo: boolean;
  /** The line under the intro when nothing is changed (‹ › if there is an earlier hole). */
  hint: string;
}

/** The holes Fix a score can reach: from the first to the one being played (or the last played). */
export function fixRange(game: GameState, round: Round): { first: number; last: number } {
  const first = round.course.holes[0]?.number ?? 1;
  const last = game.currentHole ?? (game.status === 'ended' ? lastHolePlayed(game) : null) ?? first;
  return { first, last };
}

/** A hole number moved by `delta`, held to the range. */
export function stepHole(hole: number, delta: number, range: { first: number; last: number }) {
  return Math.max(range.first, Math.min(range.last, hole + delta));
}

/**
 * What a score can be fixed to:
 * - a hole the ball is done with (holed, capped, left): 1 to the cap; a skipped one (left with no
 *   strokes) starts from a dash, so + makes it 1;
 * - the hole the ball is playing (its turn, or strokes counted out of turn): 0 to the cap (a
 *   stroke counted by mistake can go);
 * - a hole it has not played yet: nothing to fix.
 * The cap: OPEN: Cap reached (a fix is held to it).
 */
export function fixLimits(score: HoleScore | undefined, live: boolean, cap: number): FixLimits {
  if (!score) return { editable: false, min: 0, max: cap };
  if (score.finish !== null) return { editable: true, min: 1, max: cap };
  if (live || score.strokes > 0) return { editable: true, min: 0, max: cap };
  return { editable: false, min: 0, max: cap };
}

function strokesSaid(n: number): string {
  return `${n} ${n === 1 ? 'stroke' : 'strokes'}`;
}

/** The hole being fixed as Fix a score shows it. */
export function fixView(
  game: GameState,
  round: Round,
  options: { hole: number; draft: FixDraft; cap: number },
): FixView {
  const { draft, cap } = options;
  const range = fixRange(game, round);
  const hole = stepHole(options.hole, 0, range);

  const cells: FixCell[] = game.turnOrder.map((ball) => {
    const name = game.players.find((p) => p.ball === ball)?.name ?? '';
    const score = game.scores.find((s) => s.ball === ball)?.holes.find((h) => h.hole === hole);
    const live = game.activeBall === ball && game.currentHole === hole;
    const limits = fixLimits(score, live, cap);
    const game0 = score?.strokes ?? 0;
    const typed = draft[draftKey(ball, hole)];
    const value =
      limits.editable && typed !== undefined
        ? Math.max(limits.min, Math.min(limits.max, typed))
        : game0;
    // A ball still playing shows its count (0 too); elsewhere no strokes is a dash.
    const strokes = value > 0 || (limits.editable && limits.min === 0) ? value : null;
    const drafted = limits.editable && typed !== undefined && value !== game0;
    const changed = drafted || (score?.fixed ?? false);
    const said =
      strokes === null ? (limits.editable ? 'no strokes' : 'still to play') : strokesSaid(value);
    return {
      ball,
      name,
      initial: initialOf(name),
      color: colorsOf(round.balls.find((b) => b.id === ball)?.colorName ?? '').fill,
      strokes,
      value,
      limits,
      changed,
      accessibilityLabel: `${name}, hole ${hole}: ${said}${changed ? ', changed' : ''}`,
    };
  });

  return {
    hole,
    canPrevious: hole > range.first,
    canNext: hole < range.last,
    cells,
    canUndo: hasChanges(game, draft, hole, cap),
    hint: range.last > range.first ? 'Use ‹ › to fix an earlier hole.' : '',
  };
}

/** The draft with a ball's strokes on a hole moved by `delta`, within its limits. */
export function bumpDraft(
  game: GameState,
  draft: FixDraft,
  change: { ball: BallId; hole: number; delta: number; cap: number },
): FixDraft {
  const { ball, hole, delta, cap } = change;
  const score = game.scores.find((s) => s.ball === ball)?.holes.find((h) => h.hole === hole);
  const live = game.activeBall === ball && game.currentHole === hole;
  const limits = fixLimits(score, live, cap);
  if (!limits.editable) return draft;
  const key = draftKey(ball, hole);
  const from = draft[key] ?? score?.strokes ?? 0;
  const to = Math.max(limits.min, Math.min(limits.max, from + delta));
  if (to === draft[key] || (draft[key] === undefined && to === from)) return draft;
  return { ...draft, [key]: to };
}

/** The draft without anything typed on this hole ("Undo changes on hole N"). */
export function undoHole(draft: FixDraft, hole: number): FixDraft {
  const suffix = `@${hole}`;
  return Object.fromEntries(Object.entries(draft).filter(([key]) => !key.endsWith(suffix)));
}

/** A fix to send: the ball's strokes on the hole are to be `strokes`. */
export interface ScoreFix {
  hole: number;
  ball: BallId;
  strokes: number;
}

/**
 * What Done sends: every drafted score that differs from the game's as it is now (held to its
 * limits as they are now: a hole finished meanwhile no longer takes 0).
 */
export function fixesToSend(game: GameState, draft: FixDraft, cap: number): ScoreFix[] {
  const fixes: ScoreFix[] = [];
  for (const score of game.scores) {
    for (const h of score.holes) {
      const typed = draft[draftKey(score.ball, h.hole)];
      if (typed === undefined) continue;
      const live = game.activeBall === score.ball && game.currentHole === h.hole;
      const limits = fixLimits(h, live, cap);
      if (!limits.editable) continue;
      const strokes = Math.max(limits.min, Math.min(limits.max, typed));
      if (strokes !== h.strokes) fixes.push({ hole: h.hole, ball: score.ball, strokes });
    }
  }
  return fixes;
}

function hasChanges(game: GameState, draft: FixDraft, hole: number, cap: number): boolean {
  return fixesToSend(game, draft, cap).some((fix) => fix.hole === hole);
}
