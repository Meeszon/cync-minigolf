import { Easing, ReduceMotion } from 'react-native-reanimated';

import type { Bezier } from '@/theme/motion';

export function bezier([x1, y1, x2, y2]: Bezier) {
  return Easing.bezier(x1, y1, x2, y2);
}

/**
 * For timings whose code already handles Reduce Motion itself: Reanimated's default would skip
 * them, turning reduced fades into jumps.
 */
export const evenWhenReduced = { reduceMotion: ReduceMotion.Never } as const;
