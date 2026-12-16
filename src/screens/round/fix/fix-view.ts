import { t } from '@/copy';
import {
  colorsOf,
  holeOnShow,
  initialOf,
  type BallId,
  type GameState,
  type HoleScore,
  type Round,
} from '@/domain';

export type FixDraft = Readonly<Record<string, number>>;

export function draftKey(ball: BallId, hole: number): string {
  return `${ball}@${hole}`;
}

interface FixLimits {
  editable: boolean;
  min: number;
  max: number;
}

export interface FixCell {
  ball: BallId;
  name: string;
  initial: string;
  color: string;
  strokes: number | null;
  value: number;
  sensed: number;
  limits: FixLimits;
  accessibilityLabel: string;
}

export interface FixCard {
  hole: number;
  reachable: boolean;
  now: boolean;
  fixed: boolean;
  caption: FixCaption;
}

export type FixCaption = 'swipeBack' | 'steppers';

export interface FixView {
  hole: number;
  first: number;
  last: number;
  cells: FixCell[];
  cards: FixCard[];
  caption: FixCaption;
}

export function fixRange(game: GameState, round: Round): { first: number; last: number } {
  const first = round.course.holes[0]?.number ?? 1;
  return { first, last: holeOnShow(game, round) };
}

export function clampHole(hole: number, range: { first: number; last: number }) {
  return Math.max(range.first, Math.min(range.last, hole));
}

// OPEN: Cap reached.
export function fixLimits(score: HoleScore | undefined, live: boolean, cap: number): FixLimits {
  if (!score) return { editable: false, min: 0, max: cap };
  if (score.finish !== null) return { editable: true, min: 1, max: cap };
  if (live || score.strokes > 0) return { editable: true, min: 0, max: cap };
  return { editable: false, min: 0, max: cap };
}

export function fixView(
  game: GameState,
  round: Round,
  options: { hole: number; draft: FixDraft; cap: number },
): FixView {
  const { draft, cap } = options;
  const range = fixRange(game, round);
  const hole = clampHole(options.hole, range);

  const words = t().round.fix;
  const cells: FixCell[] = game.turnOrder.map((ball) => {
    const name = game.players.find((p) => p.ball === ball)?.name ?? '';
    const score = game.scores.find((s) => s.ball === ball)?.holes.find((h) => h.hole === hole);
    const live = game.activeBall === ball && game.currentHole === hole;
    const limits = fixLimits(score, live, cap);
    const sensed = score?.sensed ?? 0;
    const typed = draft[draftKey(ball, hole)];
    const value =
      limits.editable && typed !== undefined
        ? Math.max(limits.min, Math.min(limits.max, typed))
        : (score?.strokes ?? 0);
    const counts = (n: number) => n > 0 || (limits.editable && limits.min === 0);
    const strokes = counts(value) ? value : null;
    return {
      ball,
      name,
      initial: initialOf(name),
      color: colorsOf(round.balls.find((b) => b.id === ball)?.colorName ?? '').fill,
      strokes,
      value,
      sensed,
      limits,
      accessibilityLabel: words.cell({
        name,
        hole,
        strokes,
        editable: limits.editable,
        changed: value !== sensed,
      }),
    };
  });

  const captionOf = (number: number): FixCaption =>
    number === game.currentHole && range.last > range.first ? 'swipeBack' : 'steppers';
  const cards: FixCard[] = round.course.holes.map(({ number }) => ({
    hole: number,
    reachable: number >= range.first && number <= range.last,
    now: number === game.currentHole,
    fixed: game.scores.some((s) => {
      const score = s.holes.find((h) => h.hole === number);
      if (!score) return false;
      const value = draft[draftKey(s.ball, number)] ?? score.strokes;
      return value !== score.sensed;
    }),
    caption: captionOf(number),
  }));
  const caption = captionOf(hole);

  return { hole, first: range.first, last: range.last, cells, cards, caption };
}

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

export interface ScoreFix {
  hole: number;
  ball: BallId;
  strokes: number;
}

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
