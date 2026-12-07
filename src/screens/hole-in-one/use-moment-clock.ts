import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { copyPose, restingPose, type BallPose } from '@/components/ball';
import { clamp01 } from '@/components/ball/easing';
import { DIAL_PITCH } from '@/components/dial/ball-dial';

import {
  ballAt,
  momentTimes,
  type MomentKind,
  type MomentLayout,
  type MomentTimes,
} from './moment-plan';
import type { MomentRun, RunStep } from './use-moment-run';

/** A frame longer than this (a hitch) moves the clock on by no more. */
const MAX_STEP = 0.05;
/** The lent ball comes back on the dial over this long, if it is still in view (seconds). */
const GIVE_BACK = 0.3;

/** The steps the clock reports, each once per run. */
interface FiredSteps {
  coupon: boolean;
  wait: boolean;
  dropped: boolean;
  passed: boolean;
}

/** What every part of the moment reads to know where it is. */
export interface ClockProps {
  clock: SharedValue<number>;
  /** The clock when a coupon button was tapped, or -1. */
  backAt: SharedValue<number>;
  reduced: boolean;
}

/** Seconds since a button was tapped (`back` is the clock then, or negative), or -1. */
export function sinceBack(clock: number, back: number): number {
  'worklet';
  return back < 0 ? -1 : Math.max(0, clock - back);
}

interface MomentClockOptions {
  layout: MomentLayout;
  /** The round is over: the ball is not given back on the tee. */
  roundOver: boolean;
  report: (id: number, step: RunStep) => void;
}

/**
 * The moment's one clock, on the UI thread: it runs from the first frame of a run until the ball
 * is given back, moves the lent ball's pose, and reports each step to `report` once.
 */
export function useMomentClock(
  run: MomentRun | null,
  { layout, roundOver, report }: MomentClockOptions,
) {
  const runId = run?.id ?? -1;
  const kind = run?.kind ?? 'later';
  const reduced = run?.reduced ?? false;
  const source = run?.source ?? null;
  const times = useMemo(() => momentTimes(kind, reduced), [kind, reduced]);

  const clock = useSharedValue(-1);
  // No frame after the moment is over, even before the JS side has switched the callback off.
  const running = useSharedValue(false);
  const backAt = useSharedValue(-1);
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

  // No dial to lend the ball (it never happens on the round screen): it rests on the tee.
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
      // The first frame: the ball exactly where the dial has it.
      t = 0;
      copyPose(source ? source.get() : fallback, p);
      start.set({ x: p.x, y: p.y });
    } else {
      t += Math.min(MAX_STEP, (info.timeSincePreviousFrame ?? 16.7) / 1000);
      if (!handed.get()) {
        // From the second frame this canvas draws it: the dial hides its own, with its shadow.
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
      // Give the ball back: by now it has rolled out of sight. Should it still be on the tee (it
      // has the next turn too), it fades back in rather than popping up.
      let shown = 1;
      if (source) {
        const s = source.get();
        const st = start.get();
        // Still on the tee: within a putt's nudge of where it was (a new hole tumbles it there).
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

  // Start the clock for a new run.
  useEffect(() => {
    if (runId < 0) return;
    scheduleOnUI(() => {
      'worklet';
      clock.set(-1);
      backAt.set(-1);
      fired.set(noneFired());
      handed.set(false);
      endAt.set(Infinity);
      running.set(true);
    });
    frame.setActive(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  /** A coupon button was tapped: the drop and the pass now count from this frame. */
  const markBack = useCallback(() => {
    scheduleOnUI(() => {
      'worklet';
      if (backAt.get() < 0) backAt.set(clock.get());
    });
  }, [backAt, clock]);

  return { clock, backAt, handed, pose, times, markBack };
}

function noneFired(): FiredSteps {
  'worklet';
  return { coupon: false, wait: false, dropped: false, passed: false };
}

/** When the turn passes: on the plan for a later one, after a button for the coupon. */
function passTime(kind: MomentKind, back: number, times: MomentTimes): number {
  'worklet';
  if (kind === 'later') return times.passAt;
  return back >= 0 ? back + times.passAfterBack : Infinity;
}
