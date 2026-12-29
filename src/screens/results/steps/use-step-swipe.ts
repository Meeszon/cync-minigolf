import { usePanGesture } from 'react-native-gesture-handler';
import { cancelAnimation, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { RESULTS } from '../results-layout';
import { cardAt, fingerAt, stepSwipedTo, swipedBy } from './step-swipe';
import type { StepHold } from './use-step-hold';

const { slop, failY, rubber, clickAfter } = RESULTS.swipe;

export function useStepSwipe(
  { drag, at, held, following, springBack }: StepHold,
  turn: (by: 1 | -1) => void,
  enabled: boolean,
) {
  const origin = useSharedValue(0);
  const duringChange = useSharedValue(false);
  const endedAt = useSharedValue(0);

  const swipe = usePanGesture({
    enabled,
    activeOffsetX: [-slop, slop],
    failOffsetY: [-failY, failY],
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      duringChange.set(held.get());
      following.set(!held.get());
      if (held.get()) return;
      const card = drag[at.get()];
      cancelAnimation(card);
      origin.set(fingerAt(card.get(), at.get()) - e.translationX);
    },
    onUpdate: (e) => {
      'worklet';
      if (!following.get()) return;
      drag[at.get()].set(cardAt(origin.get() + e.translationX, at.get()));
    },
    onDeactivate: (e) => {
      'worklet';
      endedAt.set(Date.now());
      const follows = following.get();
      following.set(false);
      if (!follows) {
        const by = swipedBy(e.translationX, e.velocityX);
        if (duringChange.get() && !e.canceled && by !== 0) scheduleOnRN(turn, by);
        return;
      }
      const from = at.get();
      const finger = origin.get() + e.translationX;
      const to = e.canceled ? from : stepSwipedTo(finger, e.velocityX, from);
      if (to === from) {
        const pulled = cardAt(finger, from) === finger ? 1 : rubber;
        springBack(e.canceled ? 0 : e.velocityX * pulled);
        return;
      }
      held.set(true);
      scheduleOnRN(turn, to > from ? 1 : -1);
    },
    onFinalize: () => {
      'worklet';
      if (!following.get()) return;
      following.set(false);
      springBack(0);
    },
  });

  // A mouse swipe on the web still ends in a click on what it started on.
  const justSwiped = () => Date.now() - endedAt.get() < clickAfter;

  return { swipe, justSwiped };
}
