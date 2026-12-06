// What Round not started and In round show, worked out from the game state. Nothing here counts
// anything: every number comes from `gameState` (src/domain); this only picks and words them.

import { ballColors } from '@/components/ball/ball-colors';
import { initialOf } from '@/components/ball/initial';
import type { RankRow } from '@/components/ranking/rank-list';
import type { BallId, GameState, HoleInOne, HoleScore, Round } from '@/domain';

/** One ball on the dial: its seat (its place in the group, fixed for the round), colour, glyph. */
export interface DialBallView {
  ball: BallId;
  seat: number;
  /** The logo colour printed on it. */
  print: string;
  /** The putt count while it is live ("0": the venue's logo), else the player's initial. */
  glyph: string;
  /** The player's initial. */
  initial: string;
  /** Its strokes per hole number. */
  strokes: Readonly<Record<number, number>>;
}

export interface RoundView {
  status: GameState['status'];
  /** The hole being played (1 before the round starts). */
  hole: number;
  holes: number;
  /** Whose turn it is, and who is next up. Null before the round starts. */
  live: BallId | null;
  next: BallId | null;
  liveName: string | null;
  /** The live ball's strokes on this hole. */
  liveStrokes: number;
  /** In turn order. */
  rows: RankRow[];
  /** The live ball's row, for the highlight. */
  activeRow: number | null;
  balls: DialBallView[];
}

/** A ball's colours, by its colour name. */
export function colorsOf(colorName: string) {
  return ballColors.find((c) => c.name.toLowerCase() === colorName.toLowerCase()) ?? ballColors[0];
}

/** Vs par as the round shows it: "−2" (a real minus), "E", "+1". */
export function formatVsPar(diff: number): string {
  if (diff < 0) return `−${-diff}`;
  if (diff > 0) return `+${diff}`;
  return 'E';
}

function strokesLabel(n: number): string {
  return `${n} ${n === 1 ? 'stroke' : 'strokes'}`;
}

/** The game as the round's screen shows it. */
export function roundView(game: GameState, round: Round): RoundView {
  const started = game.status !== 'notStarted';
  // Once the round is over the last hole played stays on screen until Results takes over.
  const hole =
    game.currentHole ??
    (game.status === 'ended' ? lastHolePlayed(game) : null) ??
    round.course.holes[0]?.number ??
    1;
  const live = started ? game.activeBall : null;
  const next = live ? (game.upNext[0] ?? null) : null;
  const order = started ? game.turnOrder : round.balls.map((b) => b.id);

  const scoreOn = (ball: BallId): HoleScore | undefined =>
    game.scores.find((s) => s.ball === ball)?.holes.find((h) => h.hole === hole);
  const playerOf = (ball: BallId) => game.players.find((p) => p.ball === ball);
  const colorOf = (ball: BallId) =>
    colorsOf(round.balls.find((b) => b.id === ball)?.colorName ?? '');

  const rows: RankRow[] = order.map((ball) => {
    const name = playerOf(ball)?.name ?? '';
    const score = scoreOn(ball);
    const strokes = score?.strokes ?? 0;
    const isLive = ball === live;
    // Holed, capped (OPEN: Cap reached: it looks like any finished hole) or left.
    const done = started && !isLive && (score?.finish ?? null) !== null;
    const shows = started && (isLive || strokes > 0);
    const value = shows ? String(strokes) : '–';
    const valueLabel = !started
      ? 'not started'
      : isLive
        ? `putting now, ${strokesLabel(strokes)}`
        : shows
          ? `${strokesLabel(strokes)} this hole`
          : 'still to play this hole';
    return {
      key: ball,
      name,
      initial: initialOf(name),
      color: colorOf(ball).fill,
      value,
      valueLabel,
      // OPEN: In round vs par. The walkthrough's vpRow: this hole's strokes against its par.
      note: done && score && strokes > 0 ? formatVsPar(strokes - score.par) : null,
      done,
      bold: isLive,
      // A score a phone fixed: the small dot by the count (the walkthrough's dotOp).
      marked: shows && (score?.fixed ?? false),
    };
  });

  const balls = round.balls.map((b, seat) => {
    const isLive = b.id === live;
    const initial = initialOf(playerOf(b.id)?.name ?? b.colorName);
    const holes = game.scores.find((s) => s.ball === b.id)?.holes ?? [];
    return {
      ball: b.id,
      seat,
      print: colorsOf(b.colorName).print,
      glyph: !started ? '0' : isLive ? String(scoreOn(b.id)?.strokes ?? 0) : initial,
      initial,
      strokes: Object.fromEntries(holes.map((h) => [h.hole, h.strokes])),
    };
  });

  const activeRow = live ? order.indexOf(live) : -1;
  return {
    status: game.status,
    hole,
    holes: round.course.holes.length,
    live,
    next,
    liveName: live ? (playerOf(live)?.name ?? null) : null,
    liveStrokes: live ? (scoreOn(live)?.strokes ?? 0) : 0,
    rows,
    activeRow: activeRow >= 0 ? activeRow : null,
    balls,
  };
}

/** The furthest hole any ball has strokes on. */
export function lastHolePlayed(game: GameState): number | null {
  let last: number | null = null;
  for (const score of game.scores) {
    for (const h of score.holes)
      if (h.strokes > 0 && (last === null || h.hole > last)) last = h.hole;
  }
  return last;
}

/** Holes in one in `after` that were not in `before` (each is one ball on one hole). */
export function newHolesInOne(
  before: readonly HoleInOne[],
  after: readonly HoleInOne[],
): HoleInOne[] {
  const seen = new Set(before.map((h) => `${h.ball}@${h.hole}`));
  return after.filter((h) => !seen.has(`${h.ball}@${h.hole}`));
}

/** The nav ring's label, for VoiceOver. */
export function navLabel(view: RoundView): string {
  return view.status === 'notStarted'
    ? `Round not started, hole ${view.hole} of ${view.holes}`
    : `Hole ${view.hole} of ${view.holes}`;
}
