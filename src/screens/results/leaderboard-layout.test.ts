import type { ScoreField } from '@/domain';

import { BOARD, leaderboardLayout } from './leaderboard-layout';
import { leaderboardOf, type ResultsPlayer } from './results-view';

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

  it('puts a tick every 5 strokes under its bar', () => {
    const view = leaderboardOf(field, [player('A', 50)]);
    const board = leaderboardLayout(view, 342, BOARD.height);
    expect(board.ticks.map((t) => t.label)).toContain('50');
    expect(board.ticks.find((t) => t.label === '50')!.x).toBe(board.xOf(50));
  });
});
