import { t } from '@/copy';
import type { BallId, GameState, ResultsPlayer } from '@/domain';

import { parLabel, parSaid, strokes } from '../results-copy';

interface RaceLine {
  ball: BallId;
  fill: string;
  initial: string;
  place: number;
  vsPar: number[];
  totals: number[];
}

export interface RaceView {
  holes: number;
  lo: number;
  hi: number;
  step: number;
  grid: { value: number; label: string }[];
  lines: RaceLine[];
  accessibilityLabel: string;
}

export function raceOf(game: GameState, players: readonly ResultsPlayer[]): RaceView {
  const holes = game.scores[0]?.holes.length ?? 0;
  const byBall = new Map(players.map((p) => [p.ball, p]));
  const lines: RaceLine[] = game.scores
    .map((score) => {
      const p = byBall.get(score.ball)!;
      return {
        ball: score.ball,
        fill: p.fill,
        initial: p.initial,
        place: p.place,
        vsPar: [0, ...score.running.map((r) => r.vsPar)],
        totals: [0, ...score.running.map((r) => r.total)],
      };
    })
    // Worst first, so the best line is drawn on top.
    .sort(
      (a, b) =>
        b.place - a.place ||
        players.findIndex((p) => p.ball === b.ball) - players.findIndex((p) => p.ball === a.ball),
    );

  const all = lines.flatMap((l) => l.vsPar);
  let lo = Math.min(0, ...all);
  let hi = Math.max(0, ...all);
  const minSpan = holes > 9 ? 6 : 4;
  if (hi - lo < minSpan) {
    const add = minSpan - (hi - lo);
    lo -= Math.ceil(add / 2);
    hi += Math.floor(add / 2);
  }
  const span = hi - lo;
  const step = span <= 7 ? 1 : span <= 14 ? 2 : span <= 30 ? 5 : 10;
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const grid: RaceView['grid'] = [];
  for (let v = lo; v <= hi; v += step) grid.push({ value: v, label: parLabel(v) });

  const final = players
    .map(
      (p) =>
        `${p.name} ${t().common.ordinal(p.place)} with ${strokes(p.total)}, ${parSaid(p.vsPar)}`,
    )
    .join('; ');
  return {
    holes,
    lo,
    hi,
    step,
    grid,
    lines,
    accessibilityLabel: `Strokes against par after every hole. Final: ${final}.`,
  };
}
