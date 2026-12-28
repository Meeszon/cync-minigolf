import type { ResultsPlayer, ScoreField } from '@/domain';

import { axisTicks, BOARD, chartHeightIn, leaderboardLayout } from './leaderboard-layout';
import { leaderboardOf } from './leaderboard-view';

const field: ScoreField = {
  days: 30,
  totals: Array.from({ length: 21 }, (_, i) => ({
    strokes: 40 + i,
    players: Math.round(100 * Math.exp(-((i - 10) ** 2) / 20)),
  })),
};

const player = (name: string, total: number, you = false): ResultsPlayer => ({
  ball: name,
  name,
  initial: name[0],
  fill: '#fff',
  place: 1,
  total,
  vsPar: 0,
  you,
});

describe('the leaderboard chart', () => {
  it('draws whole-pixel bars, the fewest strokes on the right', () => {
    const view = leaderboardOf(field, [player('A', 50)]);
    const board = leaderboardLayout(view, 342, BOARD.height);
    const nb = view.hi - view.lo + 1;
    expect(board.bars).toHaveLength(nb);
    const bw = Math.floor(342 / nb);
    expect(board.bars.every((b) => b.width === bw - 2)).toBe(true);
    expect(board.bars[0].left).toBeGreaterThan(board.bars[nb - 1].left);
    expect(board.xOf(view.lo)).toBeGreaterThan(board.xOf(view.hi));
  });

  it('stands each flag on its bar', () => {
    const view = leaderboardOf(field, [player('A', 50)]);
    const board = leaderboardLayout(view, 342, BOARD.height);
    const [flag] = board.flags;
    const bar = board.bars[50 - view.lo];
    expect(flag.top + flag.stem).toBe(BOARD.height - bar.height);
    expect(flag.x).toBe(board.xOf(50));
  });

  it('lifts a flag whose label would touch its neighbour’s', () => {
    const view = leaderboardOf(field, [player('A', 50, true), player('B', 51)]);
    const board = leaderboardLayout(view, 342, BOARD.height);
    const [worse, better] = board.flags;
    expect(Math.abs(worse.top - better.top)).toBeGreaterThanOrEqual(BOARD.stack);
  });

  it('leaves far-apart flags in the same lane', () => {
    const view = leaderboardOf(field, [player('A', 42), player('B', 58)]);
    const board = leaderboardLayout(view, 342, BOARD.height);
    expect(board.flags[0].top).toBe(board.flags[1].top);
  });

  it('lights every bar you beat and no other', () => {
    const view = leaderboardOf(field, [player('A', 47), player('B', 50, true)]);
    const { bars } = leaderboardLayout(view, 327, BOARD.height);
    expect(bars.map((b) => b.lit)).toEqual(bars.map((_, k) => view.lo + k > 50));
  });

  it('shows the lit bars when only one player was beaten, far out in the tail', () => {
    const view = leaderboardOf(field, [player('A', 71, true), player('B', 72)]);
    const { bars } = leaderboardLayout(view, 327, BOARD.minHeight);
    const lit = bars.filter((b, k) => b.lit && view.bins[k] > 0);
    expect(lit).toHaveLength(1);
    expect(lit[0].height).toBeGreaterThanOrEqual(BOARD.minLit);
  });

  it('lights your own bar when you beat nobody', () => {
    const view = leaderboardOf(field, [player('A', 72, true)]);
    const { bars } = leaderboardLayout(view, 327, BOARD.minHeight);
    expect(bars.flatMap((b, k) => (b.lit ? [view.lo + k] : []))).toEqual([72]);
    expect(bars[72 - view.lo].height).toBeGreaterThanOrEqual(BOARD.minLit);
  });

  it('keeps six neighbouring flags on the chart on the iPhone 13 mini, none touching', () => {
    const wide: ScoreField = {
      days: 30,
      totals: Array.from({ length: 33 }, (_, i) => ({
        strokes: 34 + i,
        players: Math.round(110 * Math.exp(-((i - 16) ** 2) / 46)),
      })),
    };
    const others = [51, 52, 53, 54, 55].map((total, i) => player(`P${i}`, total));
    const view = leaderboardOf(wide, [player('Me', 56, true), ...others]);
    const chart = chartHeightIn(513, 106);
    const { flags } = leaderboardLayout(view, 327, chart);
    const tops = flags.map((f) => f.top).sort((a, b) => a - b);
    const ballRadius = 14;
    expect(tops[0]).toBeGreaterThanOrEqual(BOARD.labelTop);
    expect(tops[5] + ballRadius).toBeLessThan(chart);
    for (let i = 1; i < tops.length; i++)
      expect(tops[i] - tops[i - 1]).toBeGreaterThanOrEqual(BOARD.labelTop + ballRadius + 8);
  });

  describe('the stroke numbers', () => {
    const inStrokes = (total: number) => `${total} strokes`;
    const ticksOver = (barWidth: number) =>
      axisTicks({ lo: 41, hi: 67 }, (total) => (67 - total) * barWidth, inStrokes).map(
        (t) => t.label,
      );

    it('stand every 5, with the unit on the leftmost', () => {
      expect(ticksOver(18)).toEqual(['65 strokes', '60', '55', '50', '45']);
    });

    it('stand every 10 where the unit would touch the next number', () => {
      expect(ticksOver(12)).toEqual(['60 strokes', '50']);
    });
  });
});
