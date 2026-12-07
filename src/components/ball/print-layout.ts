import type { BallMark } from '@/venue/types';

import { PRINT_REACH } from './sphere';

/** Sharp up to the biggest ball in the designs. */
export const PRINT_PIXELS = 512;

/** Pixels per artwork unit, and the artwork point at the print's centre. */
export function printLayout(mark: BallMark, pixels = PRINT_PIXELS) {
  const longest = Math.max(mark.box.width, mark.box.height);
  return {
    scale: ((mark.size / PRINT_REACH) * pixels) / longest,
    centreX: mark.box.x + mark.box.width / 2,
    centreY: mark.box.y + mark.box.height / 2,
  };
}
