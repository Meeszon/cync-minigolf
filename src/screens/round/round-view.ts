import { t } from '@/copy';
import { formatNumber } from '@/format';
import {
  colorsOf,
  holeOnShow,
  initialOf,
  type BallId,
  type GameState,
  type HoleScore,
  type Round,
} from '@/domain';

import type { RankRow } from './hole/rank-list';

interface DialBallView {
  ball: BallId;
  seat: number;
  glyph: string;
  strokes: Readonly<Record<number, number>>;
}

export interface RoundView {
  status: GameState['status'];
  hole: number;
  holes: number;
  live: BallId | null;
  onTee: boolean;
  next: BallId | null;
  liveName: string | null;
  liveStrokes: number;
  rows: RankRow[];
  activeRow: number | null;
  balls: DialBallView[];
}

export function roundView(game: GameState, round: Round): RoundView {
  const started = game.status !== 'notStarted';
  const hole = holeOnShow(game, round);
  const live = started ? game.activeBall : null;
  const onTee = live !== null && game.activeOnTee;
  const next = live ? (game.upNext[0] ?? null) : null;
  const order = started ? game.turnOrder : round.balls.map((b) => b.id);

  const scoreOn = (ball: BallId): HoleScore | undefined =>
    game.scores.find((s) => s.ball === ball)?.holes.find((h) => h.hole === hole);
  const playerOf = (ball: BallId) => game.players.find((p) => p.ball === ball);
  const colorOf = (ball: BallId) =>
    colorsOf(round.balls.find((b) => b.id === ball)?.colorName ?? '');

  const words = t().round.row;
  const aced = (ball: BallId) => game.holesInOne.some((h) => h.ball === ball && h.hole === hole);
  const rows: RankRow[] = order.map((ball) => {
    const name = playerOf(ball)?.name ?? '';
    const score = scoreOn(ball);
    const strokes = score?.strokes ?? 0;
    const isLive = ball === live;
    const done = started && !isLive && (score?.finish ?? null) !== null;
    const vsPar = done && score && strokes > 0 ? strokes - score.par : null;
    const shows = started && (isLive || strokes > 0);
    const value = shows ? formatNumber(strokes) : '–';
    const valueLabel = !started
      ? words.notStarted
      : isLive && !onTee
        ? words.toTee
        : isLive
          ? words.putting(strokes)
          : shows
            ? words.played(strokes, aced(ball))
            : words.toPlay;
    return {
      key: ball,
      name,
      initial: initialOf(name),
      color: colorOf(ball).fill,
      value,
      valueLabel,
      note: vsPar === null ? null : t().scores.vsPar(vsPar),
      noteSaid: vsPar === null ? null : t().scores.vsParSaid(vsPar),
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
      glyph: !started ? '0' : inSpot ? String(scoreOn(b.id)?.strokes ?? 0) : initial,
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

export function navLabel(view: RoundView): string {
  return t().round.holeOf(view.hole, view.holes, view.status !== 'notStarted');
}
