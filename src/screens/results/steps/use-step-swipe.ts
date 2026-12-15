import { useLayoutEffect, useMemo, useRef } from 'react';
import { PanResponder } from 'react-native';

import { RESULTS } from '../results-layout';

/** A sideways swipe over the stage turns one step on or back. */
export function useStepSwipe(turn: (by: 1 | -1) => void) {
  const turnRef = useRef(turn);
  useLayoutEffect(() => {
    turnRef.current = turn;
  });
  const swipe = useMemo(
    () =>
      // The ref is read in the handlers, never during render.
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * RESULTS.swipe.ratio,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) < RESULTS.swipe.distance) return;
          if (Math.abs(g.dx) < Math.abs(g.dy) * RESULTS.swipe.ratio) return;
          turnRef.current(g.dx < 0 ? 1 : -1);
        },
      }),
    [],
  );
  return swipe.panHandlers;
}
