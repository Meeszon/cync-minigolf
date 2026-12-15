import { crownHeight } from '@/components/crown/crown-shape';
import type { ResultsPlayer } from '@/domain';

import { strokes } from '../results-copy';

export interface PodiumColumn {
  player: ResultsPlayer;
  face: number;
  ring: number;
  number: 48 | 32;
  width: number;
  height: number;
  pad: number;
  winner: boolean;
}

export interface PodiumView {
  columns: PodiumColumn[];
  rest: ResultsPlayer[];
  rowHeight: number;
  crownWidth: number;
}

const PODIUM_SIZES: Record<
  number,
  { f1: number; f2: number; h1: number; w1: number; w2: number; row: number }
> = {
  2: { f1: 104, f2: 84, h1: 176, w1: 132, w2: 124, row: 48 },
  3: { f1: 92, f2: 72, h1: 168, w1: 112, w2: 104, row: 48 },
  4: { f1: 88, f2: 68, h1: 156, w1: 112, w2: 104, row: 48 },
  5: { f1: 84, f2: 64, h1: 144, w1: 112, w2: 104, row: 48 },
  6: { f1: 76, f2: 58, h1: 128, w1: 112, w2: 104, row: 46 },
};

const BLOCK_SHARE: Record<number, number> = { 1: 1, 2: 0.72 };

export function podiumOf(players: readonly ResultsPlayer[], fit = 0): PodiumView {
  const n = Math.min(6, Math.max(2, players.length));
  const sizes = PODIUM_SIZES[n];
  const top = players.slice(0, n === 2 ? 2 : 3);
  // Left to right: second, first, third (two players: second, first).
  const order = top.length === 2 ? [1, 0] : [1, 0, 2];
  const h1 = Math.max(sizes.h1 * 0.55, sizes.h1 - fit);
  const columns = order
    .filter((i) => top[i] !== undefined)
    .map((i): PodiumColumn => {
      const player = top[i];
      const winner = player.place === 1;
      const height = Math.round(h1 * (BLOCK_SHARE[player.place] ?? 0.54));
      const face = winner ? sizes.f1 : sizes.f2;
      return {
        player,
        face,
        ring: face >= 80 ? 4 : 3,
        number: winner ? 48 : 32,
        width: winner ? sizes.w1 : sizes.w2,
        height,
        pad: Math.round(Math.min(winner ? 18 : 14, height * 0.12)),
        winner,
      };
    });
  return {
    columns,
    rest: players.slice(top.length),
    rowHeight: sizes.row,
    crownWidth: n >= 6 ? 30 : 36,
  };
}

export function podiumHeight(podium: PodiumView, heading: number): number {
  const crown = crownHeight(podium.crownWidth) + 8;
  const column = Math.max(
    ...podium.columns.map((c) => (c.winner ? crown : 0) + c.face + 12 + 22 + 2 + 20 + 8 + c.height),
  );
  const rest = podium.rest.length > 0 ? 12 + 16 + podium.rest.length * podium.rowHeight : 0;
  return 8 + heading + 8 + column + 14 + rest + 8;
}

/** Points to take off the blocks so the podium step fits in `room`. */
export function fitFor(players: readonly ResultsPlayer[], heading: number, room: number): number {
  return Math.max(0, Math.ceil(podiumHeight(podiumOf(players), heading) - room));
}

export function podiumSaid(p: ResultsPlayer): string {
  return `${p.name}, place ${p.place}, ${strokes(p.total)}`;
}

export function restSaid(p: ResultsPlayer): string {
  return `${p.place}, ${p.name}, ${strokes(p.total)}`;
}
