import type { BallMark } from '@/venue/types';

import { PRINT_REACH } from './sphere';

/** The print images are this many pixels square: sharp up to the biggest ball in the designs. */
export const PRINT_PIXELS = 512;

/**
 * Where a mark goes on the print image: scale (pixels per artwork unit) and the artwork point at
 * the print's centre. The print covers ±PRINT_REACH ball radii, so a mark `size` (of the ball's
 * diameter) across spans size / PRINT_REACH of it.
 */
export function printLayout(mark: BallMark, pixels = PRINT_PIXELS) {
  const longest = Math.max(mark.box.width, mark.box.height);
  return {
    scale: ((mark.size / PRINT_REACH) * pixels) / longest,
    centreX: mark.box.x + mark.box.width / 2,
    centreY: mark.box.y + mark.box.height / 2,
  };
}
