import { usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { holeAt, restFrame, scrubFrame, type RaceFrame, type RaceGeometry } from './race-plan';

interface RaceScrubOptions {
  g: RaceGeometry;
  frame: SharedValue<RaceFrame>;
  replaying: SharedValue<boolean>;
  onFrame: (frame: RaceFrame) => void;
  stepSwipe: PanGesture;
}

export function useRaceScrub({ g, frame, replaying, onFrame, stepSwipe }: RaceScrubOptions) {
  const hole = useSharedValue(-1);
  const moved = useSharedValue(false);
  const enabled = useDerivedValue(() => !replaying.get());

  const show = (f: RaceFrame) => {
    'worklet';
    frame.set(f);
    scheduleOnRN(onFrame, f);
  };
  const pick = (x: number) => {
    'worklet';
    const picked = holeAt(g, x);
    if (replaying.get() || picked === hole.get()) return;
    hole.set(picked);
    show(scrubFrame(g, picked));
  };

  return usePanGesture({
    enabled,
    minDistance: 1,
    block: stepSwipe,
    onBegin: (e) => {
      'worklet';
      hole.set(-1);
      moved.set(false);
      pick(e.x);
    },
    onActivate: (e) => {
      'worklet';
      moved.set(true);
      pick(e.x);
    },
    onUpdate: (e) => {
      'worklet';
      pick(e.x);
    },
    onFinalize: (e) => {
      'worklet';
      if (replaying.get() || hole.get() < 0) return;
      // A touch that never moved also ends as canceled.
      if ((moved.get() && e.canceled) || hole.get() >= g.holes) show(restFrame(g));
    },
  });
}
