import { motion } from '@/theme/motion';

import { layoutMove } from './layout-move';

interface EnterFrom {
  y?: number;
  scale?: number;
  duration: number;
  delay?: number;
}

/** Entering animation for what arrives in place. Reduce Motion: opacity only. */
export function enterFrom({ y = 0, scale = 1, duration, delay = 0 }: EnterFrom, reduced: boolean) {
  return layoutMove(
    { opacity: 0, y: reduced ? 0 : y, scale: reduced ? 1 : scale },
    { opacity: 1, y: 0, scale: 1 },
    { duration, delay, curve: motion.easing.out },
  );
}
