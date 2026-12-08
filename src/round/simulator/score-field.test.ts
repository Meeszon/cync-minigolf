import { fieldSize } from '@/domain';

import { courseFor } from './course';
import { simulatedField } from './score-field';

const course = courseFor(18);
const par = course.holes.reduce((sum, h) => sum + h.par, 0);

describe('the simulated score field', () => {
  it('is the same for the same round', () => {
    expect(simulatedField(course, 7)).toEqual(simulatedField(course, 7));
  });

  it('holds about 1,300 players over the last 30 days', () => {
    const field = simulatedField(course, 7);
    expect(field.days).toBe(30);
    expect(fieldSize(field)).toBeGreaterThan(900);
    expect(fieldSize(field)).toBeLessThan(1700);
  });

  it('peaks a few strokes over par and tails off both ways', () => {
    const { totals } = simulatedField(course, 7);
    const peak = totals.reduce((a, b) => (b.players > a.players ? b : a));
    expect(peak.strokes).toBeGreaterThanOrEqual(par);
    expect(peak.strokes).toBeLessThanOrEqual(par + 8);
    expect(totals[0].players).toBeLessThan(peak.players / 10);
    expect(totals.at(-1)!.players).toBeLessThan(peak.players / 10);
    expect(totals.every((t) => Number.isInteger(t.players) && t.players > 0)).toBe(true);
  });
});
