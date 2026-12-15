import type { HoleScore } from '@/domain';

import { formatHole, formatVsPar } from './format';

const hole = (overrides: Partial<HoleScore>): HoleScore => ({
  hole: 1,
  par: 3,
  strokes: 0,
  sensed: 0,
  finish: null,
  counted: false,
  holeInOne: false,
  fixed: false,
  ...overrides,
});

describe('formatVsPar', () => {
  it('writes even, over and under par', () => {
    expect(formatVsPar(0)).toBe('E');
    expect(formatVsPar(3)).toBe('+3');
    expect(formatVsPar(-2)).toBe('-2');
  });
});

describe('formatHole', () => {
  it('marks how the hole went', () => {
    expect(formatHole(hole({}))).toBe('.');
    expect(formatHole(hole({ strokes: 2 }))).toBe('2~');
    expect(formatHole(hole({ strokes: 3, finish: 'holed' }))).toBe('3');
    expect(formatHole(hole({ strokes: 1, finish: 'holed', holeInOne: true }))).toBe('1*');
    expect(formatHole(hole({ strokes: 9, finish: 'capped' }))).toBe('9c');
    expect(formatHole(hole({ strokes: 4, finish: 'left' }))).toBe('4>');
    expect(formatHole(hole({ finish: 'left' }))).toBe('0>');
    expect(formatHole(hole({ strokes: 5, finish: 'holed', fixed: true }))).toBe('5!');
  });
});
