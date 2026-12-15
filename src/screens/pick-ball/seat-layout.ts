// Measured from the header and the button, so things keep their places on the 13 mini.

import type { BallSpot } from '@/components/ball';
import { GROUP_LAYOUT } from '@/components/group/group-layout';

const GRIDS = {
  2: { rows: [2], size: 112, colW: 160, rowGap: 32 },
  3: { rows: [3], size: 88, colW: 112, rowGap: 32 },
  4: { rows: [2, 2], size: 96, colW: 148, rowGap: 32 },
  5: { rows: [3, 2], size: 80, colW: 114, rowGap: 24 },
  6: { rows: [3, 3], size: 80, colW: 114, rowGap: 24 },
} as const;

const LABEL_ROOM = 40;

export interface SeatSpot extends BallSpot {
  /** The ball's column; its label is centred in it. */
  colW: number;
  labelGap: number;
}

/** The seat balls in rows of 2 or 3, centred in the band between the heading and the button. */
export function seatLayout(
  count: number,
  area: { width: number; top: number; bottom: number },
): SeatSpot[] {
  const n = Math.min(6, Math.max(2, Math.round(count))) as keyof typeof GRIDS;
  const grid = GRIDS[n];
  const labelGap = grid.size >= 96 ? 18 : 14;
  const rowH = grid.size + labelGap + LABEL_ROOM;
  const height = grid.rows.length * rowH + (grid.rows.length - 1) * grid.rowGap;
  const top = (area.top + area.bottom) / 2 - height / 2;
  const spots: SeatSpot[] = [];
  grid.rows.forEach((cols, row) => {
    for (let col = 0; col < cols; col++) {
      spots.push({
        x: area.width / 2 + (col - (cols - 1) / 2) * grid.colW,
        y: top + row * (rowH + grid.rowGap) + grid.size / 2,
        size: grid.size,
        colW: grid.colW,
        labelGap,
      });
    }
  });
  return spots;
}

/** Offsets from the bottom of the header row. */
export const PICK_LAYOUT = {
  titleTop: GROUP_LAYOUT.titleTop,
  bandTop: 118,
  /** Above the button. */
  bandGap: 28,
  heroY: 134,
  heroSize: 136,
  nameTop: 252,
} as const;

export function nameSpot(width: number, headerBottom: number): BallSpot {
  return { x: width / 2, y: headerBottom + PICK_LAYOUT.heroY, size: PICK_LAYOUT.heroSize };
}
