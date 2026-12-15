import { useState } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { RESULTS } from '../results-layout';

/** Mounted while `open`: closing plays out before it goes. */
export function useScorecardCover(reduceMotion: boolean) {
  const [open, setOpen] = useState(false);
  const progress = useSharedValue(0);
  const show = () => {
    setOpen(true);
    progress.set(0);
    progress.set(withTiming(1, { duration: reduceMotion ? 200 : RESULTS.cover.riseIn }));
  };
  const hide = () =>
    progress.set(
      withTiming(0, { duration: RESULTS.cover.out }, (done) => {
        'worklet';
        if (done) scheduleOnRN(setOpen, false);
      }),
    );
  return { open, progress, show, hide };
}
