import type { ResultsPlayer, ScoreField } from '@/domain';

import { BOARD, chartHeightIn, leaderboardLayout } from './leaderboard-layout';
import { labelWidth, leaderboardOf } from './leaderboard-view';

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

const wide: ScoreField = {
  days: 30,
  totals: Array.from({ length: 33 }, (_, i) => ({
    strokes: 34 + i,
    players: Math.round(110 * Math.exp(-((i - 16) ** 2) / 46)),
  })),
};

describe('the leaderboard chart', () => {
  it('draws whole-pixel bars, the fewest strokes on the right', () => {
    const view = leaderboardOf(field, [player('A', 50)]);
    const board = leaderboardLayout(view, 342, BOARD.height);
    const nb = view.hi - view.lo + 1;
    expect(board.bars).toHaveLength(nb);
    const bw = Math.floor(342 / nb);
    expect(board.bars.every((b) => b.width === bw - 2)).toBe(true);
    expect(board.bars[0].left).toBeGreaterThan(board.bars[nb - 1].left);
  });

  it('stands each flag on its bar', () => {
    const view = leaderboardOf(field, [player('A', 50)]);
    const board = leaderboardLayout(view, 342, BOARD.height);
    const [flag] = board.flags;
    const bar = board.bars[50 - view.lo];
    expect(flag.top + flag.stem).toBe(BOARD.height - bar.height);
    expect(flag.x).toBe(Math.floor(bar.left + bar.width / 2));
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

  it('lights only your own bar', () => {
    const view = leaderboardOf(field, [player('A', 47), player('B', 50, true)]);
    const { bars } = leaderboardLayout(view, 327, BOARD.height);
    expect(bars.flatMap((b, k) => (b.lit ? [view.lo + k] : []))).toEqual([50]);
  });

  it('shows your bar far out in the tail', () => {
    const view = leaderboardOf(field, [player('A', 72, true)]);
    const { bars } = leaderboardLayout(view, 327, BOARD.minHeight);
    expect(bars[72 - view.lo].height).toBeGreaterThanOrEqual(BOARD.minLit);
  });

  it('keeps six neighbouring flags on the chart on the iPhone 13 mini, none touching', () => {
    const others = [51, 52, 53, 54, 55].map((total, i) => player(`P${i}`, total));
    const view = leaderboardOf(wide, [player('Me', 56, true), ...others]);
    const chart = chartHeightIn(513, 72);
    const { flags } = leaderboardLayout(view, 327, chart);
    const tops = flags.map((f) => f.top).sort((a, b) => a - b);
    const ballRadius = 14;
    expect(tops[0]).toBeGreaterThanOrEqual(BOARD.labelTop);
    expect(tops[5] + ballRadius).toBeLessThan(chart);
    for (let i = 1; i < tops.length; i++)
      expect(tops[i] - tops[i - 1]).toBeGreaterThanOrEqual(BOARD.labelTop + ballRadius + 8);
  });

  it.each([325, 298])('closes six neighbouring flags up to fit a %d tall chart', (chart) => {
    const six = [56, 51, 52, 53, 54, 55].map((total, i) => player(`P${i}`, total, i === 0));
    const { flags, bars } = leaderboardLayout(leaderboardOf(wide, six), 327, chart);
    const tops = flags.map((f) => f.top).sort((a, b) => a - b);
    const ballRadius = 14;
    expect(tops[0]).toBeGreaterThanOrEqual(BOARD.labelTop);
    expect(tops[5] + ballRadius).toBeLessThan(chart - Math.max(...bars.map((b) => b.height)));
    for (let i = 1; i < tops.length; i++)
      expect(tops[i] - tops[i - 1]).toBeGreaterThanOrEqual(BOARD.labelTop + ballRadius);
  });

  it.each([156, 252])('keeps every bar and label on the screen with a total of %d', (worst) => {
    const crowd = {
      ...field,
      totals: field.totals.map((t) => ({ ...t, players: t.players * 50 })),
    };
    const view = leaderboardOf(crowd, [player('A', worst, true), player('B', 41)]);
    const { bars, flags } = leaderboardLayout(view, 327, BOARD.minHeight);
    for (const bar of bars) {
      expect(bar.width).toBeGreaterThanOrEqual(1);
      expect(bar.left).toBeGreaterThanOrEqual(0);
      expect(bar.left + bar.width).toBeLessThanOrEqual(327);
    }
    for (const { index, x, labelShift } of flags) {
      const half = labelWidth(view.flags[index].label) / 2;
      expect(x + labelShift - half).toBeGreaterThanOrEqual(-BOARD.labelOut);
      expect(x + labelShift + half).toBeLessThanOrEqual(327 + BOARD.labelOut);
    }
  });

  it('keeps the bars narrow when hardly anyone has played', () => {
    const view = leaderboardOf({ days: 30, totals: [] }, [player('A', 50), player('B', 50)]);
    const { bars } = leaderboardLayout(view, 327, BOARD.height);
    expect(Math.max(...bars.map((b) => b.width))).toBeLessThan(BOARD.maxBar);
  });
});
