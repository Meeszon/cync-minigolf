import { Easing, ReduceMotion } from 'react-native-reanimated';

import type { Bezier } from '@/theme/tokens';

/** A Reanimated easing from a motion token's cubic-bezier control points. */
export function bezier([x1, y1, x2, y2]: Bezier) {
  return Easing.bezier(x1, y1, x2, y2);
}

/**
 * For a timing whose code already chooses what happens under Reduce Motion (usually: opacity
 * only, shorter): play it anyway. Reanimated's default skips every timing when Reduce Motion is
 * on, which turned the motion plan's reduced fades into jumps.
 */
export const evenWhenReduced = { reduceMotion: ReduceMotion.Never } as const;
