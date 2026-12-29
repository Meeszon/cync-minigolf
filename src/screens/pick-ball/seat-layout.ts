import type { BallSpot } from '@/components/ball';
import { GROUP_LAYOUT } from '@/components/group/group-layout';

import type { HeroRoom } from './keyboard-travel';

const GRIDS = {
  2: { rows: [2], size: 112, colW: 160, rowGap: 32 },
  3: { rows: [3], size: 88, colW: 112, rowGap: 32 },
  4: { rows: [2, 2], size: 96, colW: 148, rowGap: 32 },
  5: { rows: [3, 2], size: 80, colW: 114, rowGap: 24 },
  6: { rows: [3, 3], size: 80, colW: 114, rowGap: 24 },
} as const;

const LABEL_ROOM = 40;
const LABEL_HEIGHT = 18;
const MIN_ROW_GAP = 16;
const RING_ROOM = 10;
const SIDE_ROOM = 8;

export interface SeatSpot extends BallSpot {
  colW: number;
  labelGap: number;
}

export function seatLayout(
  count: number,
  area: { width: number; top: number; bottom: number },
): SeatSpot[] {
  const n = Math.min(6, Math.max(2, Math.round(count))) as keyof typeof GRIDS;
  const grid = GRIDS[n];
  const colW = Math.min(grid.colW, (area.width - 2 * SIDE_ROOM) / Math.max(...grid.rows));
  const labelGap = grid.size >= 96 ? 18 : 14;
  const rowH = grid.size + labelGap + LABEL_ROOM;
  const height = grid.rows.length * rowH + (grid.rows.length - 1) * grid.rowGap;
  const top = Math.max((area.top + area.bottom) / 2 - height / 2, area.top + RING_ROOM);
  const over = Math.max(0, top + height - (LABEL_ROOM - LABEL_HEIGHT) - area.bottom);
  const gaps = grid.rows.length - 1;
  const rowGap = Math.max(MIN_ROW_GAP, grid.rowGap - over / Math.max(1, gaps));
  const size = grid.size - Math.max(0, over - gaps * (grid.rowGap - rowGap)) / grid.rows.length;
  const pitch = size + labelGap + LABEL_ROOM + rowGap;
  const spots: SeatSpot[] = [];
  grid.rows.forEach((cols, row) => {
    for (let col = 0; col < cols; col++) {
      spots.push({
        x: area.width / 2 + (col - (cols - 1) / 2) * colW,
        y: top + row * pitch + size / 2,
        size,
        colW,
        labelGap,
      });
    }
  });
  return spots;
}

export const PICK_LAYOUT = {
  titleTop: GROUP_LAYOUT.titleTop,
  titleHeight: 70,
  titleGap: 16,
  bandGap: 28,
  heroY: 134,
  heroSize: 136,
  heroLeast: 64,
  heroGap: 8,
  nameTop: 252,
} as const;

const { heroY, heroSize, heroLeast, heroGap, nameTop } = PICK_LAYOUT;

export const HERO_ROOM: HeroRoom = {
  size: heroSize,
  least: heroLeast,
  above: heroY - heroSize / 2 - heroGap,
  below: nameTop - heroY - heroSize / 2 - heroGap,
};

export function nameSpot(width: number, headerBottom: number): BallSpot {
  return { x: width / 2, y: headerBottom + PICK_LAYOUT.heroY, size: PICK_LAYOUT.heroSize };
}
