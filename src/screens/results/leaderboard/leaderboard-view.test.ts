import type { ResultsPlayer, ScoreField } from '@/domain';

import { leaderboardOf, percentBeaten } from './leaderboard-view';

const player = (
  place: number,
  name: string,
  extra: Partial<ResultsPlayer> = {},
): ResultsPlayer => ({
  ball: name.toLowerCase(),
  name,
  initial: name[0],
  fill: '#fff',
  place,
  total: 20 + place,
  vsPar: place,
  you: false,
  ...extra,
});

describe('the leaderboard', () => {
  const field: ScoreField = {
    days: 30,
    totals: [
      { strokes: 18, players: 1 },
      { strokes: 20, players: 10 },
      { strokes: 22, players: 40 },
      { strokes: 24, players: 30 },
      { strokes: 26, players: 10 },
      { strokes: 30, players: 9 },
    ],
  };

  it('places each total in the field with the group in it, and marks yours', () => {
    const players = [player(1, 'A', { total: 19 }), player(2, 'B', { total: 23, you: true })];
    const board = leaderboardOf(field, players);
    expect(board.size).toBe(102);
    expect(board.flags.map((f) => [f.total, f.place, f.label])).toEqual([
      [23, 53, 'You · #53'],
      [19, 2, '2nd'],
    ]);
  });

  it('says what share of the other players you beat, breaking only before “beat”', () => {
    const board = leaderboardOf(field, [
      player(1, 'Kim', { total: 19 }),
      player(2, 'Sam', { total: 23, you: true }),
    ]);
    expect(board.heading).toBe('You beat\u00A049%');
    expect(board.intro).toBe('of players here in the last 30 days');
    expect(board.litTotal).toBe(23);
  });

  it('does not count a tie as a win, in the field or in the group', () => {
    const tied: ScoreField = { days: 30, totals: [{ strokes: 22, players: 2 }] };
    const board = leaderboardOf(tied, [
      player(1, 'Sam', { total: 22, you: true }),
      player(1, 'Kim', { total: 22 }),
      player(3, 'Bo', { total: 25 }),
    ]);
    expect(board.heading).toBe('You beat\u00A025%');
  });

  it('is about the group’s best player while no ball is claimed', () => {
    const board = leaderboardOf(field, [
      player(2, 'Sam', { total: 23 }),
      player(1, 'Kim', { total: 17 }),
    ]);
    expect(board.heading).toBe('Kim beat\u00A0100%');
    expect(board.litTotal).toBe(17);
  });

  it('claims no win over players here when only the group has played', () => {
    const board = leaderboardOf({ days: 30, totals: [] }, [
      player(1, 'Kim', { total: 19, you: true }),
      player(2, 'Sam', { total: 23 }),
    ]);
    expect(board.heading).toBe('First group here');
    expect(board.intro).toBe('in the last 30 days');
  });

  it('gives only the player count to a player who beat nobody', () => {
    const board = leaderboardOf(field, [
      player(1, 'Kim', { total: 19 }),
      player(2, 'Sam', { total: 40, you: true }),
    ]);
    expect(board.heading).toBe('102 players');
    expect(board.intro).toBe('Here, in the last 30 days');
  });

  it.each([
    [1, 1138, 1],
    [387, 1138, 34],
    [1137, 1138, 99],
    [1138, 1138, 100],
  ])('beating %d of %d others is %d%%', (beaten, others, percent) => {
    expect(percentBeaten(beaten, others)).toBe(percent);
  });

  it('stacks players on the same total on one flag, yours on top', () => {
    const players = [player(1, 'A', { total: 22 }), player(1, 'B', { total: 22, you: true })];
    const board = leaderboardOf(field, players);
    expect(board.flags).toHaveLength(1);
    expect(board.flags[0].players.map((p) => p.name)).toEqual(['B', 'A']);
  });

  it('bins the field from lo to hi, folding the tails into the ends', () => {
    const board = leaderboardOf(field, [player(1, 'A', { total: 22 })]);
    expect(board.bins).toHaveLength(board.hi - board.lo + 1);
    expect(board.bins.reduce((a, b) => a + b, 0)).toBe(101);
  });

  it('reaches past the group’s best and worst totals', () => {
    const board = leaderboardOf(field, [
      player(1, 'A', { total: 5 }),
      player(2, 'B', { total: 60 }),
    ]);
    expect(board.lo).toBeLessThanOrEqual(4);
    expect(board.hi).toBeGreaterThanOrEqual(61);
  });

  it('never places a total past the player count', () => {
    const board = leaderboardOf(field, [
      player(1, 'A', { total: 40 }),
      player(2, 'B', { total: 41 }),
    ]);
    expect(board.flags.map((f) => f.place)).toEqual([102, 101]);
    expect(board.size).toBe(102);
  });
});
