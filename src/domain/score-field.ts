import type { ScoreField } from './types';

export function fieldSize(field: ScoreField): number {
  return field.totals.reduce((sum, t) => sum + t.players, 0);
}

export function fieldPlace(field: ScoreField, strokes: number): number {
  return 1 + field.totals.reduce((sum, t) => sum + (t.strokes < strokes ? t.players : 0), 0);
}
