import type { Course, ScoreField } from '@/domain';

import { createRandom } from './random';

export function simulatedField(course: Course, seed: number): ScoreField {
  const random = createRandom(seed ^ 0x5f3759df);
  const holes = course.holes.length;
  const par = course.holes.reduce((sum, h) => sum + h.par, 0);
  const players = random.int(1100, 1450);
  const mean = par + 0.2 * holes + random.between(-0.5, 0.5);
  const sd = Math.sqrt(holes * 0.75 + holes * holes * 0.03);
  const totals: { strokes: number; players: number }[] = [];
  for (
    let strokes = Math.max(holes, Math.floor(mean - 3.5 * sd));
    strokes <= mean + 3.5 * sd;
    strokes++
  ) {
    const share = phi((strokes + 0.5 - mean) / sd) - phi((strokes - 0.5 - mean) / sd);
    const count = Math.round(players * share);
    if (count > 0) totals.push({ strokes, players: count });
  }
  return { days: 30, totals };
}

function phi(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

function erf(x: number): number {
  const sign = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-a * a);
  return sign * y;
}
