// What Scores shows, picked and worded from the game state.

import { initialOf } from '@/components/ball/initial';
import type { ScoreColumn, ScoreRow } from '@/components/scores/score-grid';
import type { ScoreCell } from '@/components/scores/score-tile';
import { colorsOf, type BallId, type GameState, type HoleScore, type Round } from '@/domain';

import { formatVsPar } from './round-view';

export interface ScoresView {
  /** In turn order, as the hole's list. */
  columns: ScoreColumn[];
  rows: ScoreRow[];
  holes: number;
  /** Null before or after the round. */
  current: number | null;
  accessibilityLabel: string;
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export function ordinal(rank: number): string {
  return ORDINALS[rank - 1] ?? `${rank}th`;
}

function vsParSaid(diff: number): string {
  if (diff === 0) return 'even par';
  return `${Math.abs(diff)} ${diff < 0 ? 'under' : 'over'} par`;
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
export function scoresView(game: GameState, round: Round, { vsPar = false } = {}): ScoresView {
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
    const status =
      current === null
        ? ''
        : ball === live
          ? `, putting on hole ${current}`
          : pending
            ? `, still to play hole ${current}`
            : `, played hole ${current}`;
    return {
      key: ball,
      name,
      initial: initialOf(name),
      color: colorsOf(round.balls.find((b) => b.id === ball)?.colorName ?? '').fill,
      active: ball === live,
      vsPar: formatVsPar(vsPar),
      place: ordinal(rank),
      first: rank === 1,
      pending,
      accessibilityLabel: `${name}, ${vsParSaid(vsPar)}, ${total} ${total === 1 ? 'stroke' : 'strokes'}${status}, ${ordinal(rank)}`,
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
    const said = cells
      .map((cell, i) => {
        const name = columns[i]?.name ?? '';
        if (cell.state === 'empty') return `${name} not played`;
        if (cell.state === 'playing') return `${name} ${cell.strokes} so far`;
        if (vsPar && cell.strokes !== null) return `${name} ${vsParSaid(cell.strokes - par)}`;
        return `${name} ${cell.strokes}`;
      })
      .join(', ');
    return {
      hole,
      current: hole === current,
      later: current !== null && hole > current,
      fixable: current !== null && hole <= current,
      cells,
      accessibilityLabel: `Hole ${hole}${hole === current ? ', being played' : ''}: ${said}`,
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
    accessibilityLabel:
      current === null ? `Scorecard, ${holes} holes` : `Scorecard, hole ${current} of ${holes}`,
  };
}
