import { t } from '@/copy';
import { crownHeight } from '@/components/crown/crown-shape';
import type { ResultsPlayer } from '@/domain';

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

const LEAST = { block: 0.55, row: 36, face: 0.55 };

const BLOCK_SHARE: Record<number, number> = { 1: 1, 2: 0.72 };

export function podiumOf(players: readonly ResultsPlayer[], fit = 0): PodiumView {
  const n = Math.min(6, Math.max(2, players.length));
  const sizes = PODIUM_SIZES[n];
  const top = players.slice(0, n === 2 ? 2 : 3);
  const order = top.length === 2 ? [1, 0] : [1, 0, 2];
  const rest = players.slice(top.length);
  const h1 = Math.max(sizes.h1 * LEAST.block, sizes.h1 - fit);
  const afterBlocks = Math.max(0, fit - Math.floor(sizes.h1 - h1));
  const rowHeight = Math.max(
    LEAST.row,
    sizes.row - (rest.length > 0 ? Math.ceil(afterBlocks / rest.length) : 0),
  );
  const afterRows = Math.max(0, afterBlocks - rest.length * (sizes.row - rowHeight));
  const f1 = Math.max(Math.round(sizes.f1 * LEAST.face), sizes.f1 - afterRows);
  const f2 = Math.round((sizes.f2 * f1) / sizes.f1);
  const columns = order
    .filter((i) => top[i] !== undefined)
    .map((i): PodiumColumn => {
      const player = top[i];
      const winner = player.place === 1;
      const height = Math.round(h1 * (BLOCK_SHARE[player.place] ?? 0.54));
      const face = winner ? f1 : f2;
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
    rest,
    rowHeight,
    crownWidth: n >= 6 ? 30 : 36,
  };
}

export function revealTurns(columns: readonly PodiumColumn[]): number[] {
  const places = [...new Set(columns.map((c) => c.player.place))].sort((a, b) => b - a);
  return columns.map((c) => places.indexOf(c.player.place));
}

export function podiumHeight(podium: PodiumView, heading: number, textScale = 1): number {
  const crown = crownHeight(podium.crownWidth) + 8;
  const words = (22 + 20) * textScale;
  const column = Math.max(
    ...podium.columns.map((c) => (c.winner ? crown : 0) + c.face + 12 + words + 2 + 8 + c.height),
  );
  const rest = podium.rest.length > 0 ? 12 + 16 + podium.rest.length * podium.rowHeight : 0;
  return 8 + heading * textScale + 8 + column + 14 + rest + 8;
}

export function fitFor(
  players: readonly ResultsPlayer[],
  heading: number,
  room: number,
  textScale = 1,
): number {
  return Math.max(0, Math.ceil(podiumHeight(podiumOf(players), heading, textScale) - room));
}

export function podiumSaid(p: ResultsPlayer): string {
  return t().results.podium.said(p.name, p.place, p.total);
}

export function restSaid(p: ResultsPlayer): string {
  return t().results.podium.restSaid(p.place, p.name, p.total);
}
