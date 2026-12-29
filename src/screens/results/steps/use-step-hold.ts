import {
  cancelAnimation,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { runOnUIAsync, scheduleOnUI } from 'react-native-worklets';

import { evenWhenReduced, useSharedValues } from '@/components/motion';

import { RESULTS } from '../results-layout';
import type { Step } from './step-track';

export interface StepHold {
  drag: SharedValue<number>[];
  at: SharedValue<Step>;
  held: SharedValue<boolean>;
  following: SharedValue<boolean>;
  springBack: (velocity: number) => void;
  hold: () => Promise<number>;
  letGo: () => void;
}

export function useStepHold(reduceMotion: boolean): StepHold {
  const drag = useSharedValues([0, 0, 0]);
  const at = useSharedValue<Step>(0);
  const held = useSharedValue(false);
  const following = useSharedValue(false);

  const springBack = (velocity: number) => {
    'worklet';
    const { duration, dampingRatio } = RESULTS.swipe.settle;
    drag[at.get()].set(
      withSpring(0, {
        duration,
        dampingRatio: reduceMotion ? 1 : dampingRatio,
        overshootClamping: reduceMotion,
        velocity,
        ...evenWhenReduced,
      }),
    );
  };

  const hold = () =>
    runOnUIAsync(() => {
      'worklet';
      held.set(true);
      following.set(false);
      const card = drag[at.get()];
      cancelAnimation(card);
      return card.get();
    });

  const letGo = () =>
    scheduleOnUI(() => {
      'worklet';
      held.set(false);
      if (drag[at.get()].get() !== 0) springBack(0);
    });

  return { drag, at, held, following, springBack, hold, letGo };
}
