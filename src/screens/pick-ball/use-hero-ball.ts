import { useCallback, useEffect, useRef, useState } from 'react';
import {
  useReducedMotion,
  useSharedValue,
  withTiming,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';

import { restingPose, useBallMotion, type BallSpot, type Wobble } from '@/components/ball';
import { SEAT } from '@/components/ball/motions';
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

/** Your seat on Your group: where it is now, and how its mark prints (BallPose.seatMark). */
export interface GroupSeat extends BallSpot {
  seatMark: number;
}

/**
 * The walkthrough's hand-over in the seat: the 3D ball, already identical to the flat seat ball,
 * stays on top of it this long after the seat ball shows, then goes.
 */
const SEAT_HANDOVER_MS = 160;

/**
 * Your ball as the 3D hero: it takes over from the flat seat ball, rises and spins up to Your
 * name, sways there, and on Back rewinds into its seat (then the seat ball takes over again).
 * From Your name it rolls on into your seat on Your group, and back out again. One shader ball
 * moves at a time; the seat balls stay still on their own canvases.
 *
 * `lift` is how far the keyboard has lifted the hero's layer (Your name): a ball placed at a spot
 * on screen is placed that much lower in the layer.
 */
export function useHeroBall(spots: {
  seat: (ball: BallId) => BallSpot | undefined;
  name: BallSpot;
  groupSeat: () => GroupSeat | null;
  lift: SharedValue<number>;
}) {
  const reduceMotion = useReducedMotion();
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

  const handover = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelHandover = () => {
    if (handover.current) clearTimeout(handover.current);
    handover.current = null;
  };
  useEffect(() => cancelHandover, []);

  const toSeat = useCallback(
    (id: BallId) => {
      const seat = spots.groupSeat();
      if (!seat) return;
      trip.current += 1;
      const mine = trip.current;
      cancelHandover();
      setBall(id);
      ring.set(-1);
      const gone = () => {
        if (trip.current === mine) motion.place({ ...pose.get(), opacity: 0 });
      };
      // Reduced motion: no travel; the ball goes and the seat ball shows with the list.
      if (reduceMotion) {
        gone();
        return;
      }
      motion.play({ type: 'toSeat', to: seat, seatMark: seat.seatMark });
      // The seat ball shows as it lands (the flow's `seated`); this one goes just after.
      handover.current = setTimeout(gone, SEAT.to * 1000 + SEAT_HANDOVER_MS);
    },
    // `pose` is a shared value: read when the time comes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [motion, reduceMotion, ring, spots],
  );

  const fromSeat = useCallback(
    (id: BallId) => {
      const seat = spots.groupSeat();
      if (!seat) return;
      trip.current += 1;
      cancelHandover();
      setBall(id);
      ring.set(-1);
      // Exactly over the flat seat ball (wherever it is now), so the swap does not show.
      motion.place(
        restingPose(seat.x, seat.y + spots.lift.get(), seat.size, {
          flat: 1,
          seatMark: seat.seatMark,
        }),
      );
      motion.play({ type: 'fromSeat', to: spots.name }, () => motion.play({ type: 'sway' }));
    },
    [motion, ring, spots],
  );

  return { pose, ball, ring, rise, back, toSeat, fromSeat };
}
