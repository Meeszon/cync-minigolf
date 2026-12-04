import { Easing } from 'react-native-reanimated';

import type { Bezier } from '@/theme/tokens';

/** A Reanimated easing from a motion token's cubic-bezier control points. */
export function bezier([x1, y1, x2, y2]: Bezier) {
  return Easing.bezier(x1, y1, x2, y2);
}
