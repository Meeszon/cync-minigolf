// What Fix a score shows: the game's scores plus the draft, the numbers set but not sent yet.

import { initialOf } from '@/components/ball/initial';
import { colorsOf, type BallId, type GameState, type HoleScore, type Round } from '@/domain';

import { FIX_COPY } from './fix-copy';
import { lastHolePlayed } from './round-view';

/** The strokes a player has set, per ball and hole (`draftKey`), not sent yet. */
export type FixDraft = Readonly<Record<string, number>>;

export function draftKey(ball: BallId, hole: number): string {
  return `${ball}@${hole}`;
}

/** What a ball's score on a hole can be fixed to. */
interface FixLimits {
  editable: boolean;
  min: number;
  max: number;
}

/** One player's stepper on the centred hole. */
export interface FixCell {
  ball: BallId;
  name: string;
  initial: string;
  color: string;
  /** What the stepper shows; null for a dash. */
  strokes: number | null;
  /** The number − and + start from (0 for a dash). */
  value: number;
  limits: FixLimits;
  /** The draft differs from the game: Back to n shows. */
  changed: boolean;
  /** Back to n's n, the game's count; null for no score. */
  back: string | null;
  backLabel: string;
  accessibilityLabel: string;
}

/** One card on the rail. */
export interface FixCard {
  hole: number;
  /** Played (or being played): it can be centred. */
  reachable: boolean;
  /** The hole being played. */
  now: boolean;
  /** A score on it was fixed, or is changed here and not sent yet. */
  fixed: boolean;
  /** The caption with this card centred; the rail shows it as the card turns white. */
  caption: FixCaption;
}

/** `swipeBack` on the hole being played with an earlier one to go to; else `steppers`. */
export type FixCaption = 'swipeBack' | 'steppers' | 'changed';

export interface FixView {
  /** The centred hole. */
  hole: number;
  first: number;
  last: number;
  /** In the hole's turn order. */
  cells: FixCell[];
  cards: FixCard[];
  caption: FixCaption;
}

/** From the first hole to the one being played (or the last played). */
export function fixRange(game: GameState, round: Round): { first: number; last: number } {
  const first = round.course.holes[0]?.number ?? 1;
  const last = game.currentHole ?? (game.status === 'ended' ? lastHolePlayed(game) : null) ?? first;
  return { first, last };
}

export function clampHole(hole: number, range: { first: number; last: number }) {
  return Math.max(range.first, Math.min(range.last, hole));
}

/**
 * A finished hole fixes to 1..cap; the hole being played to 0..cap (a stroke counted by mistake
 * can go); an unplayed hole not at all. OPEN: Cap reached.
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

export function fixView(
  game: GameState,
  round: Round,
  options: { hole: number; draft: FixDraft; cap: number },
): FixView {
  const { draft, cap } = options;
  const range = fixRange(game, round);
  const hole = clampHole(options.hole, range);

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
    const counts = (n: number) => n > 0 || (limits.editable && limits.min === 0);
    const strokes = counts(value) ? value : null;
    const changed = limits.editable && typed !== undefined && value !== game0;
    const back = counts(game0) ? String(game0) : null;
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
      back,
      backLabel: FIX_COPY.back(name, back),
      accessibilityLabel: `${name}, hole ${hole}: ${said}${changed ? ', changed' : ''}`,
    };
  });

  const pending = new Set(fixesToSend(game, draft, cap).map((fix) => fix.hole));
  const captionOf = (number: number): FixCaption =>
    pending.has(number)
      ? 'changed'
      : number === game.currentHole && range.last > range.first
        ? 'swipeBack'
        : 'steppers';
  const cards: FixCard[] = round.course.holes.map(({ number }) => ({
    hole: number,
    reachable: number >= range.first && number <= range.last,
    now: number === game.currentHole,
    fixed:
      pending.has(number) ||
      game.scores.some((s) => s.holes.some((h) => h.hole === number && h.fixed)),
    caption: captionOf(number),
  }));
  const caption = captionOf(hole);

  return { hole, first: range.first, last: range.last, cells, cards, caption };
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

/** The draft without a ball's change on a hole: back to the game's count. */
export function restoreBall(draft: FixDraft, ball: BallId, hole: number): FixDraft {
  const key = draftKey(ball, hole);
  if (!(key in draft)) return draft;
  return Object.fromEntries(Object.entries(draft).filter(([k]) => k !== key));
}

/** A fix to send: the ball's strokes on the hole are to be `strokes`. */
export interface ScoreFix {
  hole: number;
  ball: BallId;
  strokes: number;
}

/** What closing sends, held to today's limits: a hole finished meanwhile no longer takes 0. */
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
