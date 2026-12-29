import {
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
  type PanGesture,
} from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { RESULTS } from '../results-layout';
import { holeAt, restFrame, scrubFrame, type RaceFrame, type RaceGeometry } from './race-plan';

const { hold, still } = RESULTS.race.scrub;
const { slop } = RESULTS.swipe;

interface RaceScrubOptions {
  g: RaceGeometry;
  frame: SharedValue<RaceFrame>;
  replaying: SharedValue<boolean>;
  onFrame: (frame: RaceFrame) => void;
  stepSwipe: PanGesture;
}

export function useRaceScrub({ g, frame, replaying, onFrame, stepSwipe }: RaceScrubOptions) {
  const hole = useSharedValue(-1);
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
  const letGo = (canceled: boolean) => {
    'worklet';
    if (replaying.get()) return;
    if (canceled || hole.get() >= g.holes) show(restFrame(g));
  };

  const scrub = usePanGesture({
    enabled,
    activateAfterLongPress: hold,
    failOffsetX: [-still, still],
    failOffsetY: [-still, still],
    block: stepSwipe,
    onActivate: (e) => {
      'worklet';
      hole.set(-1);
      pick(e.x);
    },
    onUpdate: (e) => {
      'worklet';
      pick(e.x);
    },
    onDeactivate: (e) => {
      'worklet';
      letGo(e.canceled);
    },
  });
  const tap = useTapGesture({
    enabled,
    maxDeltaX: slop,
    maxDeltaY: slop,
    onActivate: (e) => {
      'worklet';
      hole.set(-1);
      pick(e.x);
      letGo(false);
    },
  });

  return useCompetingGestures(scrub, tap);
}
