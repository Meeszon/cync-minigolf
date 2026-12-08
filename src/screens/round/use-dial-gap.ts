import { useEffect, useRef } from 'react';
import {
  ReduceMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion/easing';
import type { motion as motionTokens } from '@/theme/motion';

import { gapMove, gapStart, teeEaseOut, type GapMode } from './tee-gap';

/** The dial's gap round the tee, 0 closed to 1 full, moving from wherever it is. */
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
      easing: move.curve === 'in' ? bezier(motion.teeWait.easing) : teeEaseOut,
    });
    open.set(move.delay > 0 ? withDelay(move.delay, timing, ReduceMotion.Never) : timing);
  }, [mode, motion, open, reduceMotion]);
  return open;
}
