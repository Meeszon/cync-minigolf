import { useCallback, useEffect, useRef, useState } from 'react';
import {
  useReducedMotion,
  useSharedValue,
  withTiming,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';

import {
  restingPose,
  useBallMotion,
  useBallSpin,
  type BallSpot,
  type Wobble,
} from '@/components/ball';
import { NAME_PITCH, RISE_BACK, SEAT } from '@/components/ball/motions';
import type { GroupSeat } from '@/components/group/group-geometry';
import type { BallId } from '@/domain';

import { RING } from './color-ring';
import { underLift, type HeroLift } from './keyboard-travel';

const random = (a: number, b: number) => a + Math.random() * (b - a);
const sign = () => (Math.random() < 0.5 ? -1 : 1);

function randomWobble(): Wobble {
  return {
    direction: sign(),
    pitch: random(0.12, 0.25) * sign(),
    roll: random(0.1, 0.22) * sign(),
  };
}

// The 3D ball stays over the identical seat ball this long after it shows, so no frame is empty.
const SEAT_HANDOVER_MS = 160;

export function useHeroBall(spots: {
  seat: (ball: BallId) => BallSpot | undefined;
  name: BallSpot;
  groupSeat: () => GroupSeat | null;
  lift: SharedValue<HeroLift>;
}) {
  const reduceMotion = useReducedMotion();
  const [pose, motion] = useBallMotion(restingPose(0, 0, 0, { opacity: 0 }));
  const { gesture: spinGesture, controls: spin } = useBallSpin(pose);
  const sway = useCallback(() => {
    motion.play({ type: 'sway' });
    spin.setEnabled(true);
  }, [motion, spin]);
  const [ball, setBall] = useState<BallId | null>(null);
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
      spin.reset();
      motion.place(restingPose(from.x, from.y, from.size, { flat: 1, shadow: 0 }));
      motion.play({ type: 'riseAndSpin', to: spots.name, wobble: wobble.current }, sway);
      ring.set(0);
      ring.set(withTiming(RING.end, { duration: RING.end * 1000, easing: Easing.linear }));
    },
    [motion, ring, spin, spots, sway],
  );

  const back = useCallback(
    (id: BallId) => {
      const to = spots.seat(id);
      if (!to) return;
      const mine = trip.current;
      ring.set(-1);
      spin.glideHome(reduceMotion ? 0 : RISE_BACK.spin);
      motion.play({ type: 'riseBack', to, wobble: wobble.current }, () => {
        if (trip.current !== mine) return;
        setBall(null);
        motion.place(restingPose(to.x, to.y, to.size, { flat: 1, opacity: 0 }));
      });
    },
    [motion, reduceMotion, ring, spin, spots],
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
      if (reduceMotion) {
        spin.reset();
        gone();
        return;
      }
      spin.glideHome(SEAT.to);
      motion.play({ type: 'toSeat', to: seat, seatMark: seat.seatMark });
      handover.current = setTimeout(gone, SEAT.to * 1000 + SEAT_HANDOVER_MS);
    },
    // `pose` is a shared value: read when the time comes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [motion, reduceMotion, ring, spin, spots],
  );

  const fromSeat = useCallback(
    (id: BallId) => {
      const seat = spots.groupSeat();
      if (!seat) return;
      trip.current += 1;
      cancelHandover();
      setBall(id);
      ring.set(-1);
      const from = underLift(seat, spots.name, spots.lift.get());
      motion.place(restingPose(from.x, from.y, from.size, { flat: 1, seatMark: seat.seatMark }));
      motion.play({ type: 'fromSeat', to: spots.name }, sway);
    },
    [motion, ring, spots, sway],
  );

  const settle = useCallback(
    (id: BallId) => {
      const { x, y, size } = spots.name;
      setBall(id);
      spin.reset();
      motion.place(restingPose(x, y, size, { pitch: NAME_PITCH }));
      sway();
    },
    [motion, spin, spots.name, sway],
  );

  return { pose, ball, ring, spinGesture, rise, back, toSeat, fromSeat, settle };
}
