import { motion } from '@/theme/motion';

import { layoutMove } from './layout-move';

/** 1: forward (in place: upwards). -1: back. */
export type GlideDirection = 1 | -1;

/** Vertical Glide entering animation for words that swap in place. Reduced motion: opacity only. */
export function glideInY(dir: GlideDirection, k: number, reduceMotion: boolean) {
  const { glide, glideReduced } = motion;
  return layoutMove(
    { opacity: 0, y: reduceMotion ? 0 : glide.from * k * dir },
    { opacity: 1, y: 0 },
    {
      duration: reduceMotion ? glideReduced.in : glide.in,
      delay: reduceMotion ? glideReduced.gap : glide.gap,
      curve: motion.easing.out,
    },
  );
}

export function glideOutY(dir: GlideDirection, k: number, reduceMotion: boolean) {
  const { glide, glideReduced } = motion;
  return layoutMove(
    { opacity: 1, y: 0 },
    { opacity: 0, y: reduceMotion ? 0 : -glide.away * k * dir },
    { duration: reduceMotion ? glideReduced.out : glide.out, curve: motion.easing.out },
  );
}
