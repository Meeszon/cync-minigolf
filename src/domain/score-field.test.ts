import { fieldPlace, fieldSize } from './score-field';
import type { ScoreField } from './types';

const field: ScoreField = {
  days: 30,
  totals: [
    { strokes: 40, players: 2 },
    { strokes: 42, players: 5 },
    { strokes: 45, players: 10 },
    { strokes: 50, players: 3 },
  ],
};

describe('the score field (Results’ leaderboard)', () => {
  it('counts every player in it', () => {
    expect(fieldSize(field)).toBe(20);
    expect(fieldSize({ days: 30, totals: [] })).toBe(0);
  });

  it('places a total after everyone with fewer strokes', () => {
    expect(fieldPlace(field, 39)).toBe(1);
    expect(fieldPlace(field, 40)).toBe(1);
    expect(fieldPlace(field, 41)).toBe(3);
    expect(fieldPlace(field, 45)).toBe(8);
    expect(fieldPlace(field, 60)).toBe(21);
  });

  it('gives the same total the same place (ties are just ties)', () => {
    expect(fieldPlace(field, 42)).toBe(fieldPlace(field, 42));
    expect(fieldPlace(field, 42)).toBe(3);
  });

  it('does not depend on the order the totals come in', () => {
    const shuffled: ScoreField = { days: 30, totals: [...field.totals].reverse() };
    expect(fieldPlace(shuffled, 45)).toBe(8);
  });
});
