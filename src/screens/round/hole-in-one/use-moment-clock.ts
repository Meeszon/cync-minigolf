import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { copyPose, restingPose, type BallPose } from '@/components/ball';
import { clamp01 } from '@/components/motion/easing';
import { DIAL_PITCH } from '@/components/dial/ball-dial';
import { roundHaptics, type RoundHaptic } from '@/components/motion/haptics';

import {
  ballAt,
  hapticTimes,
  momentTimes,
  type MomentKind,
  type MomentLayout,
  type MomentTimes,
} from './moment-plan';
import type { MomentRun, RunStep } from './use-moment-run';

const MAX_STEP = 0.05;
const GIVE_BACK = 0.3;
// The fresh canvas needs a few frames before its first picture.
const HAND_OVER = 0.08;

interface FiredSteps {
  coupon: boolean;
  wait: boolean;
  dropped: boolean;
  passed: boolean;
  ballIn: boolean;
  title: boolean;
}

export interface ClockProps {
  clock: SharedValue<number>;
  backAt: SharedValue<number>;
  reduced: boolean;
}

export function sinceBack(clock: number, back: number): number {
  'worklet';
  return back < 0 ? -1 : Math.max(0, clock - back);
}

interface MomentClockOptions {
  layout: MomentLayout;
  roundOver: boolean;
  covered: boolean;
  report: (id: number, step: RunStep) => void;
}

export function useMomentClock(
  run: MomentRun | null,
  { layout, roundOver, covered, report }: MomentClockOptions,
) {
  const runId = run?.id ?? -1;
  const kind = run?.kind ?? 'later';
  const reduced = run?.reduced ?? false;
  const source = run?.source ?? null;
  const times = useMemo(() => momentTimes(kind, reduced), [kind, reduced]);
  const beats = useMemo(() => hapticTimes(kind, reduced), [kind, reduced]);

  const clock = useSharedValue(-1);
  // No frame after the moment is over, even before the JS side has switched the callback off.
  const running = useSharedValue(false);
  const backAt = useSharedValue(-1);
  const ordered = useSharedValue(false);
  const fired = useSharedValue<FiredSteps>(noneFired());
  const handed = useSharedValue(false);
  const endAt = useSharedValue(Infinity);
  const start = useSharedValue({ x: 0, y: 0 });
  const keepHidden = useSharedValue(roundOver);
  useEffect(() => keepHidden.set(roundOver), [keepHidden, roundOver]);
  const pose = useSharedValue<BallPose>(
    restingPose(-1000, -1000, layout.radius * 2, { restPitch: DIAL_PITCH, shadow: 0 }),
  );

  const frameRef = useRef<ReturnType<typeof useFrameCallback> | null>(null);
  const reportStep = useCallback(
    (id: number, step: RunStep) => {
      if (step === 'ended') frameRef.current?.setActive(false);
      report(id, step);
    },
    [report],
  );

  const quiet = useRef(covered);
  useEffect(() => {
    quiet.current = covered;
  }, [covered]);
  const buzz = useCallback((haptic: RoundHaptic) => {
    if (!quiet.current) roundHaptics[haptic]();
  }, []);

  const fallback = useMemo(
    () =>
      restingPose(layout.ballX, layout.ballY, layout.radius * 2, {
        restPitch: DIAL_PITCH,
        shadow: 0,
      }),
    [layout],
  );

  const frame = useFrameCallback((info) => {
    'worklet';
    if (runId < 0 || !running.get()) return;
    const p = pose.get();
    let t = clock.get();
    if (t < 0) {
      t = 0;
      copyPose(source ? source.get() : fallback, p);
      start.set({ x: p.x, y: p.y });
    } else {
      t += Math.min(MAX_STEP, (info.timeSincePreviousFrame ?? 16.7) / 1000);
      if (!handed.get() && t >= HAND_OVER) {
        handed.set(true);
        if (source) {
          source.get().opacity = 0;
          source.modify();
        }
      }
    }
    clock.set(t);

    const b = ballAt(kind, reduced, t);
    p.hole = b.hole;
    p.sink = b.sink;
    p.turnX = 1;
    p.turnY = 0;
    p.turnZ = 0;
    p.turnAngle = b.look;
    p.opacity = b.opacity;
    pose.modify();

    const back = backAt.get();
    const done = fired.get();
    if (!done.ballIn && t >= beats.ballIn) {
      done.ballIn = true;
      scheduleOnRN(buzz, 'ballIn');
    }
    if (!done.title && t >= beats.title) {
      done.title = true;
      scheduleOnRN(buzz, 'celebrate');
    }
    if (kind === 'coupon') {
      if (!done.coupon && t >= times.couponAt) {
        done.coupon = true;
        scheduleOnRN(reportStep, runId, 'coupon');
      }
      if (!done.wait && t >= times.waitAt) {
        done.wait = true;
        scheduleOnRN(reportStep, runId, 'wait');
      }
      if (!done.dropped && back >= 0 && t >= back + times.dropAfterBack) {
        done.dropped = true;
        scheduleOnRN(reportStep, runId, 'dropped');
        if (!ordered.get()) scheduleOnRN(buzz, 'stored');
      }
    }
    const passAt = passTime(kind, back, times);
    if (!done.passed && t >= passAt) {
      done.passed = true;
      endAt.set(passAt + times.endAfterPass);
      scheduleOnRN(reportStep, runId, 'passed');
    }

    const end = endAt.get();
    if (t >= end) {
      let shown = 1;
      if (source) {
        const s = source.get();
        const st = start.get();
        const inPlace = Math.hypot(s.x - st.x, s.y - st.y) < s.size * 0.1;
        if (keepHidden.get()) shown = 0;
        else if (inPlace) shown = clamp01((t - end) / (reduced ? 0.2 : GIVE_BACK));
        s.opacity = shown;
        source.modify();
      }
      if (shown >= 1 || keepHidden.get() || !source) {
        endAt.set(Infinity);
        running.set(false);
        scheduleOnRN(reportStep, runId, 'ended');
      }
    }
  }, false);
  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  useEffect(() => {
    if (runId < 0) return;
    scheduleOnUI(() => {
      'worklet';
      clock.set(-1);
      backAt.set(-1);
      ordered.set(false);
      fired.set(noneFired());
      handed.set(false);
      endAt.set(Infinity);
      running.set(true);
    });
    frame.setActive(true);
    // Once per run: the shared values and the frame callback never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  const markBack = useCallback(
    (toOrder: boolean) => {
      scheduleOnUI(() => {
        'worklet';
        if (backAt.get() >= 0) return;
        ordered.set(toOrder);
        backAt.set(clock.get());
      });
    },
    [backAt, clock, ordered],
  );

  return { clock, backAt, ordered, handed, pose, times, markBack };
}

function noneFired(): FiredSteps {
  'worklet';
  return {
    coupon: false,
    wait: false,
    dropped: false,
    passed: false,
    ballIn: false,
    title: false,
  };
}

function passTime(kind: MomentKind, back: number, times: MomentTimes): number {
  'worklet';
  if (kind === 'later') return times.passAt;
  return back >= 0 ? back + times.passAfterBack : Infinity;
}
