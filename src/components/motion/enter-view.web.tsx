import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';

import { bezier, evenWhenReduced } from './easing';
import type { EnterViewProps } from './enter-view';
import { LeaveView } from './leave-view';

const Still = createContext(false);

// Reanimated's web pins a view with a keyframe `entering` to position: absolute, so what is around it moves.
export function EnterView({ y, duration, delay = 0, children, ...view }: EnterViewProps) {
  const reduceMotion = useReducedMotion();
  const still = use(Still);
  const entered = useSharedValue(still ? 1 : 0);
  const from = reduceMotion ? 0 : y;

  useEffect(() => {
    const timing = { ...evenWhenReduced, duration, easing: bezier(motion.easing.out) };
    entered.set(withDelay(delay, withTiming(1, timing)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- enters once, on mount
  }, []);

  const enter = useAnimatedStyle(() => ({
    opacity: entered.get(),
    transform: [{ translateY: (1 - entered.get()) * from }],
  }));
  return (
    <LeaveView {...view}>
      <Animated.View style={enter}>{children}</Animated.View>
    </LeaveView>
  );
}

export function StillAtFirst({ children }: { children: ReactNode }) {
  const [still, setStill] = useState(true);
  useEffect(() => {
    const mounted = requestAnimationFrame(() => setStill(false));
    return () => cancelAnimationFrame(mounted);
  }, []);
  return <Still value={still}>{children}</Still>;
}
