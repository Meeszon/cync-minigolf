// What the score grid shows, picked from the game state; the words come in as `copy`.

import {
  colorsOf,
  initialOf,
  type BallId,
  type GameState,
  type HoleScore,
  type Round,
} from '@/domain';

import type { ScoreColumn, ScoreRow } from './score-grid';
import type { ScoreCell } from './score-tile';

export interface ScoresView {
  /** In turn order, as the hole's list. */
  columns: ScoreColumn[];
  rows: ScoreRow[];
  holes: number;
  /** Null before or after the round. */
  current: number | null;
  accessibilityLabel: string;
}

/** Where a player is on the hole being played, for VoiceOver. */
export type ScoresPlayerStatus = 'putting' | 'toPlay' | 'played';

export interface ScoresCopy {
  place: (rank: number) => string;
  column: (said: {
    name: string;
    vsPar: number;
    total: number;
    place: string;
    status: ScoresPlayerStatus | null;
    hole: number | null;
  }) => string;
  /** `vsPar` only for a finished tile with vs par on. */
  cell: (said: {
    name: string;
    state: ScoreCell['state'];
    strokes: number | null;
    vsPar: number | null;
  }) => string;
  row: (hole: number, current: boolean, cells: string[]) => string;
  grid: (holes: number, current: number | null) => string;
}

/** Vs par as the round shows it: "−2" (a real minus), "E", "+1". */
export function formatVsPar(diff: number): string {
  if (diff < 0) return `−${-diff}`;
  if (diff > 0) return `+${diff}`;
  return 'E';
}

/**
 * playing: on the hole and not done (the live ball even at 0, or strokes counted out of turn);
 * empty: not reached, or left with no strokes (a skipped hole, which a fix fills in later).
 */
export function cellOf(score: HoleScore | undefined, live: boolean): ScoreCell['state'] {
  if (!score) return 'empty';
  if (score.finish !== null) return score.strokes > 0 ? 'done' : 'empty';
  return live || score.strokes > 0 ? 'playing' : 'empty';
}

/** 1 (the brightest) to 5: by strokes, or with vs par on by strokes − par (−2 or better is 1). */
export function heatOf(strokes: number, par: number, vsPar: boolean): number {
  return Math.max(1, Math.min(5, vsPar ? strokes - par + 3 : strokes));
}

/** With `vsPar`, a finished tile shows and is coloured by its vs par; a live tile keeps its count. */
export function scoresView(
  game: GameState,
  round: Round,
  copy: ScoresCopy,
  { vsPar = false } = {},
): ScoresView {
  const playing = game.status === 'playing';
  const current = playing ? game.currentHole : null;
  const live = playing ? game.activeBall : null;
  const order: BallId[] =
    game.status === 'notStarted' ? round.balls.map((b) => b.id) : game.turnOrder;

  const scoreOf = (ball: BallId) => game.scores.find((s) => s.ball === ball);
  const nameOf = (ball: BallId) => game.players.find((p) => p.ball === ball)?.name ?? '';
  const rankOf = (ball: BallId) => game.settledRanking.find((r) => r.ball === ball)?.rank ?? 1;

  const columns: ScoreColumn[] = order.map((ball) => {
    const name = nameOf(ball);
    const score = scoreOf(ball);
    const vsPar = score?.vsPar ?? 0;
    const total = score?.total ?? 0;
    const onCurrent = current === null ? undefined : score?.holes.find((h) => h.hole === current);
    const pending = onCurrent !== undefined && onCurrent.finish === null;
    const rank = rankOf(ball);
    const place = copy.place(rank);
    const status: ScoresPlayerStatus | null =
      current === null ? null : ball === live ? 'putting' : pending ? 'toPlay' : 'played';
    return {
      key: ball,
      name,
      initial: initialOf(name),
      color: colorsOf(round.balls.find((b) => b.id === ball)?.colorName ?? '').fill,
      active: ball === live,
      vsPar: formatVsPar(vsPar),
      place,
      first: rank === 1,
      pending,
      accessibilityLabel: copy.column({ name, vsPar, total, place, status, hole: current }),
    };
  });

  const rows: ScoreRow[] = round.course.holes.map(({ number: hole, par }) => {
    const cells: ScoreCell[] = order.map((ball) => {
      const score = scoreOf(ball)?.holes.find((h) => h.hole === hole);
      const isLive = ball === live && hole === current;
      const state = cellOf(score, isLive);
      const strokes = state === 'empty' ? null : (score?.strokes ?? 0);
      const done = state === 'done' && strokes !== null;
      return {
        key: ball,
        state,
        strokes,
        label:
          strokes === null ? null : done && vsPar ? formatVsPar(strokes - par) : String(strokes),
        heat: done ? heatOf(strokes, par, vsPar) : null,
        fixed: score?.fixed ?? false,
      };
    });
    const said = cells.map((cell, i) =>
      copy.cell({
        name: columns[i]?.name ?? '',
        state: cell.state,
        strokes: cell.strokes,
        vsPar: vsPar && cell.state === 'done' && cell.strokes !== null ? cell.strokes - par : null,
      }),
    );
    return {
      hole,
      current: hole === current,
      later: current !== null && hole > current,
      fixable: current !== null && hole <= current,
      cells,
      accessibilityLabel: copy.row(hole, hole === current, said),
      signature: [
        hole === current ? 'c' : current !== null && hole > current ? 'l' : 'p',
        ...cells.map(
          (c) => `${c.key}:${c.state}:${c.label ?? ''}:${c.heat ?? ''}:${c.fixed ? 'f' : ''}`,
        ),
      ].join('|'),
    };
  });

  const holes = round.course.holes.length;
  return {
    columns,
    rows,
    holes,
    current,
    accessibilityLabel: copy.grid(holes, current),
  };
}
