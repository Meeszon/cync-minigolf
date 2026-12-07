// What Scores shows, worked out from the game state. Nothing here counts anything: every number
// comes from `gameState` (src/domain); this only picks and words them.

import { initialOf } from '@/components/ball/initial';
import type { ScoreCell, ScoreColumn, ScoreRow } from '@/components/scores/score-grid';
import { colorsOf, type BallId, type GameState, type HoleScore, type Round } from '@/domain';

import { formatVsPar } from './round-view';

export interface ScoresView {
  /** In turn order: whoever plays first on the left, as the hole's list. */
  columns: ScoreColumn[];
  /** One per course hole. */
  rows: ScoreRow[];
  holes: number;
  /** The hole being played, or null (before or after the round). */
  current: number | null;
  accessibilityLabel: string;
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

/** "1st", "2nd"… for a rank (1 is best). */
export function ordinal(rank: number): string {
  return ORDINALS[rank - 1] ?? `${rank}th`;
}

/** Vs par in words, for VoiceOver. */
function vsParSaid(diff: number): string {
  if (diff === 0) return 'even par';
  return `${Math.abs(diff)} ${diff < 0 ? 'under' : 'over'} par`;
}

/**
 * A tile from a ball's score on a hole:
 * - done: the ball finished the hole with strokes (holed, capped, or left after strokes): its heat.
 * - playing: the ball is on the hole and not done: the live ball (even at 0), or a ball the sensor
 *   has counted strokes for out of turn. A dashed tile with the count so far.
 * - empty: not reached, or left with no strokes (a skipped hole, which a fix fills in later).
 */
export function cellOf(score: HoleScore | undefined, live: boolean): ScoreCell['state'] {
  if (!score) return 'empty';
  if (score.finish !== null) return score.strokes > 0 ? 'done' : 'empty';
  return live || score.strokes > 0 ? 'playing' : 'empty';
}

/** The game as Scores shows it. */
export function scoresView(game: GameState, round: Round): ScoresView {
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
    // Still to play (or playing) the hole the group is on.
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

  const rows: ScoreRow[] = round.course.holes.map(({ number: hole }) => {
    const cells: ScoreCell[] = order.map((ball) => {
      const score = scoreOf(ball)?.holes.find((h) => h.hole === hole);
      const isLive = ball === live && hole === current;
      const state = cellOf(score, isLive);
      return {
        key: ball,
        state,
        strokes: state === 'empty' ? null : (score?.strokes ?? 0),
        fixed: score?.fixed ?? false,
      };
    });
    const said = cells
      .map((cell, i) => {
        const name = columns[i]?.name ?? '';
        if (cell.state === 'empty') return `${name} not played`;
        if (cell.state === 'playing') return `${name} ${cell.strokes} so far`;
        return `${name} ${cell.strokes}`;
      })
      .join(', ');
    return {
      hole,
      current: hole === current,
      later: current !== null && hole > current,
      cells,
      accessibilityLabel: `Hole ${hole}${hole === current ? ', being played' : ''}: ${said}`,
      signature: [
        hole === current ? 'c' : current !== null && hole > current ? 'l' : 'p',
        ...cells.map((c) => `${c.key}:${c.state}:${c.strokes ?? ''}:${c.fixed ? 'f' : ''}`),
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
