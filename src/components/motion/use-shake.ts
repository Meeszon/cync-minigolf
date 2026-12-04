import { useEffect } from 'react';
import {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/** The walkthrough's shake (jrShake): -8, 7, -5, 3 px and back, in 360 ms, ease-out. */
const SHAKE = [-8, 7, -5, 3, 0];
const SHAKE_MS = 360;

/**
 * Shakes sideways each time `count` goes up (a wrong code). Under reduced motion nothing moves:
 * the error line that comes with it says enough.
 */
export function useShake(count: number) {
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);

  useEffect(() => {
    if (count === 0 || reduceMotion) return;
    const step = SHAKE_MS / SHAKE.length;
    x.set(
      withSequence(
        ...SHAKE.map((to) => withTiming(to, { duration: step, easing: Easing.out(Easing.ease) })),
      ),
    );
  }, [count, reduceMotion, x]);

  return useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
}
