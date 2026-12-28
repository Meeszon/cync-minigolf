import type { ResultsPlayer, ScoreField } from '@/domain';

import { leaderboardOf } from './leaderboard-view';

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

const spaced = (text: string) => text.replaceAll('\u00A0', ' ');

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

  it('says how many you beat, agreeing with your flag', () => {
    const board = leaderboardOf(field, [
      player(1, 'Kim', { total: 19 }),
      player(2, 'Sam', { total: 23, you: true }),
    ]);
    expect(spaced(board.heading)).toBe('You beat 49 of 102 players');
    expect(board.period).toBe('Here, in the last 30 days');
    expect(board.about).toEqual({ total: 23, beaten: 49 });
    expect(board.flags[0].label).toBe('You · #53');
  });

  it('does not count a tie as a win, in the field or in the group', () => {
    const board = leaderboardOf(field, [
      player(1, 'Kim', { total: 22 }),
      player(1, 'Sam', { total: 22, you: true }),
    ]);
    expect(board.about).toEqual({ total: 22, beaten: 49 });
  });

  it('is about the group’s best player while no ball is claimed', () => {
    const board = leaderboardOf(field, [
      player(2, 'Sam', { total: 23 }),
      player(1, 'Kim', { total: 19 }),
    ]);
    expect(spaced(board.heading)).toBe('Kim beat 100 of 102 players');
    expect(board.about.total).toBe(19);
  });

  it('gives only the player count to a player who beat nobody', () => {
    const board = leaderboardOf(field, [
      player(1, 'Kim', { total: 19 }),
      player(2, 'Sam', { total: 40, you: true }),
    ]);
    expect(spaced(board.heading)).toBe('102 players');
    expect(board.period).toBe('Here, in the last 30 days');
  });

  it('breaks the result only between its phrases', () => {
    const board = leaderboardOf(field, [player(1, 'Sam', { total: 23, you: true })]);
    expect(board.heading.split(' ')).toEqual(['You', 'beat\u00A049', 'of\u00A0101\u00A0players']);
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
