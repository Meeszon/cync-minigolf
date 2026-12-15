import { useEffect, useRef } from 'react';
import {
  Easing,
  ReduceMotion,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
  type DerivedValue,
  type SharedValue,
  type WithTimingConfig,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion/easing';
import type { motion as motionTokens } from '@/theme/motion';

import { gapOpen, teeMove, teeStart, type TeeMode, type TeeTiming } from './tee-gap';

export interface Tee {
  shown: SharedValue<number>;
  ring: SharedValue<number>;
  /** The dial's gap round the tee, 0 closed to 1 full. */
  gap: DerivedValue<number>;
}

/** The tee and the dial's gap round it, from wherever they are. */
export function useTee(mode: TeeMode, reduceMotion: boolean, motion: typeof motionTokens): Tee {
  const shown = useSharedValue<number>(teeStart(mode));
  const ring = useSharedValue<number>(0);
  const gap = useDerivedValue(() => gapOpen(shown.get(), ring.get()));
  const last = useRef<TeeMode | null>(null);
  useEffect(() => {
    const move = teeMove(
      last.current,
      mode,
      reduceMotion,
      motion,
      gapOpen(shown.get(), ring.get()),
    );
    last.current = mode;
    if (!move) return;
    if (move.shown) drive(shown, move.shown, bezier(motion.cssEaseOut));
    if (move.ring) drive(ring, move.ring, Easing.linear);
  }, [mode, motion, reduceMotion, ring, shown]);
  return { shown, ring, gap };
}

function drive(value: SharedValue<number>, move: TeeTiming, easing: WithTimingConfig['easing']) {
  if (move.from !== undefined) value.set(move.from);
  if (move.delay <= 0 && move.duration <= 0) {
    value.set(move.to);
    return;
  }
  const timing = withTiming(move.to, { ...evenWhenReduced, duration: move.duration, easing });
  value.set(move.delay > 0 ? withDelay(move.delay, timing, ReduceMotion.Never) : timing);
}
