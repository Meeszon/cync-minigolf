import { useCallback, useRef, useState } from 'react';
import { useSharedValue, withTiming, Easing } from 'react-native-reanimated';

import { restingPose, useBallMotion, type BallSpot, type Wobble } from '@/components/ball';
import type { BallId } from '@/domain';

import { RING } from './color-ring';

const random = (a: number, b: number) => a + Math.random() * (b - a);
const sign = () => (Math.random() < 0.5 ? -1 : 1);

/** The little lean of the spin axis, different each time (the walkthrough's wob). */
function randomWobble(): Wobble {
  return {
    direction: sign(),
    pitch: random(0.12, 0.25) * sign(),
    roll: random(0.1, 0.22) * sign(),
  };
}

/**
 * Your ball as the 3D hero: it takes over from the flat seat ball, rises and spins up to Your
 * name, sways there, and on Back rewinds into its seat (then the seat ball takes over again).
 * One shader ball moves at a time; the seat balls stay still on their own canvases.
 */
export function useHeroBall(spots: {
  seat: (ball: BallId) => BallSpot | undefined;
  name: BallSpot;
}) {
  const [pose, motion] = useBallMotion(restingPose(0, 0, 0, { opacity: 0 }));
  /** The ball shown as the hero, or null while the seat ball shows. */
  const [ball, setBall] = useState<BallId | null>(null);
  /** Seconds into the color ring's close (-1: no ring). */
  const ring = useSharedValue(-1);
  const wobble = useRef<Wobble>(randomWobble());
  const trip = useRef(0);

  const rise = useCallback(
    (id: BallId) => {
      const from = spots.seat(id);
      if (!from) return;
      trip.current += 1;
      wobble.current = randomWobble();
      setBall(id);
      // The 3D ball starts as the flat ball, exactly over it, so the swap does not show.
      motion.place(restingPose(from.x, from.y, from.size, { flat: 1, shadow: 0 }));
      motion.play({ type: 'riseAndSpin', to: spots.name, wobble: wobble.current }, () =>
        motion.play({ type: 'sway' }),
      );
      ring.set(0);
      ring.set(withTiming(RING.end, { duration: RING.end * 1000, easing: Easing.linear }));
    },
    [motion, ring, spots],
  );

  const back = useCallback(
    (id: BallId) => {
      const to = spots.seat(id);
      if (!to) return;
      const mine = trip.current;
      ring.set(-1);
      motion.play({ type: 'riseBack', to, wobble: wobble.current }, () => {
        // Flat again, over its seat: the seat ball takes over.
        if (trip.current !== mine) return;
        setBall(null);
        motion.place(restingPose(to.x, to.y, to.size, { flat: 1, opacity: 0 }));
      });
    },
    [motion, ring, spots],
  );

  return { pose, ball, ring, rise, back };
}
