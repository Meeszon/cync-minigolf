import { useEffect, useRef } from 'react';
import {
  Easing,
  ReduceMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { evenWhenReduced } from '@/components/motion/easing';
import type { motion as motionTokens } from '@/theme/motion';

import { gapMove, gapStart, teeEaseOut, type GapMode } from './tee-gap';

/** The waiting tee's fade in (Reanimated's default timing curve, now named so the gap shares it). */
export const teeWaitEasing = Easing.inOut(Easing.quad);

/** The dial's gap round the tee, 0 closed to 1 full, moving with the tee's fade from wherever it is. */
export function useDialGap(
  mode: GapMode,
  reduceMotion: boolean,
  motion: typeof motionTokens,
): SharedValue<number> {
  const open = useSharedValue<number>(gapStart(mode));
  const last = useRef<GapMode | null>(null);
  useEffect(() => {
    const move = gapMove(last.current, mode, reduceMotion, motion);
    last.current = mode;
    if (!move) return;
    if (move.delay <= 0 && move.duration <= 0) {
      open.set(move.to);
      return;
    }
    const timing = withTiming(move.to, {
      ...evenWhenReduced,
      duration: move.duration,
      easing: move.curve === 'in' ? teeWaitEasing : teeEaseOut,
    });
    open.set(move.delay > 0 ? withDelay(move.delay, timing, ReduceMotion.Never) : timing);
  }, [mode, motion, open, reduceMotion]);
  return open;
}
