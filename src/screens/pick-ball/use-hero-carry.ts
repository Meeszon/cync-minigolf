import { useEffect } from 'react';
import {
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { easeGlide, useFollowStyle, useSwipedPage } from '@/components/motion';

import { NAME_STEP } from './pick-ball-view';

export function useHeroCarry(tripSeconds: number | null) {
  const swipe = useSwipedPage();
  const drag = swipe?.drag;
  const dragged = swipe?.dragged;
  const reduceMotion = useReducedMotion();
  const onTrip = useSharedValue(false);
  const left = useSharedValue(0);

  const followed = useDerivedValue(() => {
    const step = dragged?.get() ?? 0;
    // With Reduce Motion the ball of Your group is on Your name before its list lets go of it.
    const follows = step === NAME_STEP || (step > NAME_STEP && !reduceMotion);
    return follows ? (drag?.get() ?? 0) : 0;
  });
  const offset = useDerivedValue(() => (onTrip.get() ? left.get() : followed.get()));

  useEffect(() => {
    if (tripSeconds === null) return;
    scheduleOnUI(() => {
      'worklet';
      left.set(reduceMotion ? 0 : followed.get());
      onTrip.set(true);
      // The curve of the ball's own trip, so the two together are one straight way.
      if (!reduceMotion) {
        left.set(withTiming(0, { duration: tripSeconds * 1000, easing: easeGlide }));
      }
    });
    return () => onTrip.set(false);
  }, [followed, left, onTrip, reduceMotion, tripSeconds]);

  return useFollowStyle(offset);
}
