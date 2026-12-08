// What Round not started and In round show, picked and worded from the game state.

import { initialOf } from '@/components/ball/initial';
import type { RankRow } from '@/components/ranking/rank-list';
import { colorsOf, type BallId, type GameState, type HoleScore, type Round } from '@/domain';

/** One ball on the dial; its seat is its place in the group, fixed for the round. */
export interface DialBallView {
  ball: BallId;
  seat: number;
  print: string;
  /** The putt count while it is live ("0": the venue's logo), else the initial. */
  glyph: string;
  initial: string;
  strokes: Readonly<Record<number, number>>;
}

export interface RoundView {
  status: GameState['status'];
  /** 1 before the round starts. */
  hole: number;
  holes: number;
  /** Who is up; null before the round starts. */
  live: BallId | null;
  /** False while the app waits for `live` to be put on the tee: the live spot is empty. */
  onTee: boolean;
  next: BallId | null;
  liveName: string | null;
  liveStrokes: number;
  /** In turn order. */
  rows: RankRow[];
  activeRow: number | null;
  balls: DialBallView[];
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

export function roundView(game: GameState, round: Round): RoundView {
  const started = game.status !== 'notStarted';
  // Once the round is over the last hole played stays on screen until Results takes over.
  const hole =
    game.currentHole ??
    (game.status === 'ended' ? lastHolePlayed(game) : null) ??
    round.course.holes[0]?.number ??
    1;
  const live = started ? game.activeBall : null;
  const onTee = live !== null && game.activeOnTee;
  const next = live ? (game.upNext[0] ?? null) : null;
  const order = started ? game.turnOrder : round.balls.map((b) => b.id);

  const scoreOn = (ball: BallId): HoleScore | undefined =>
    game.scores.find((s) => s.ball === ball)?.holes.find((h) => h.hole === hole);
  const playerOf = (ball: BallId) => game.players.find((p) => p.ball === ball);
  const colorOf = (ball: BallId) =>
    colorsOf(round.balls.find((b) => b.id === ball)?.colorName ?? '');

  const aced = (ball: BallId) => game.holesInOne.some((h) => h.ball === ball && h.hole === hole);
  const rows: RankRow[] = order.map((ball) => {
    const name = playerOf(ball)?.name ?? '';
    const score = scoreOn(ball);
    const strokes = score?.strokes ?? 0;
    const isLive = ball === live;
    // Holed, capped or left. OPEN: Cap reached.
    const done = started && !isLive && (score?.finish ?? null) !== null;
    const shows = started && (isLive || strokes > 0);
    const value = shows ? String(strokes) : '–';
    const valueLabel = !started
      ? 'not started'
      : isLive && !onTee
        ? 'up next, to put the ball on the tee'
        : isLive
          ? `putting now, ${strokesLabel(strokes)}`
          : shows
            ? `${aced(ball) ? 'hole in one, ' : ''}${strokesLabel(strokes)} this hole`
            : 'still to play this hole';
    return {
      key: ball,
      name,
      initial: initialOf(name),
      color: colorOf(ball).fill,
      value,
      valueLabel,
      // OPEN: In round vs par.
      note: done && score && strokes > 0 ? formatVsPar(strokes - score.par) : null,
      done,
      bold: isLive,
      marked: shows && (score?.fixed ?? false),
    };
  });

  const balls = round.balls.map((b, seat) => {
    const inSpot = b.id === live && onTee;
    const initial = initialOf(playerOf(b.id)?.name ?? b.colorName);
    const holes = game.scores.find((s) => s.ball === b.id)?.holes ?? [];
    return {
      ball: b.id,
      seat,
      print: colorsOf(b.colorName).print,
      glyph: !started ? '0' : inSpot ? String(scoreOn(b.id)?.strokes ?? 0) : initial,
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
    onTee,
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

export function navLabel(view: RoundView): string {
  return view.status === 'notStarted'
    ? `Round not started, hole ${view.hole} of ${view.holes}`
    : `Hole ${view.hole} of ${view.holes}`;
}
