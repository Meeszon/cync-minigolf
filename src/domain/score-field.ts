import type { ScoreField } from './types';

export function fieldSize(field: ScoreField): number {
  return field.totals.reduce((sum, t) => sum + t.players, 0);
}

export function fieldPlace(field: ScoreField, strokes: number): number {
  return 1 + field.totals.reduce((sum, t) => sum + (t.strokes < strokes ? t.players : 0), 0);
}

export function fieldBeaten(field: ScoreField, strokes: number): number {
  return field.totals.reduce((sum, t) => sum + (t.strokes > strokes ? t.players : 0), 0);
}

export function fieldWith(field: ScoreField, strokes: readonly number[]): ScoreField {
  return {
    ...field,
    totals: [...field.totals, ...strokes.map((total) => ({ strokes: total, players: 1 }))],
  };
}
