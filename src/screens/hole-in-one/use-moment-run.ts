import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion, type SharedValue } from 'react-native-reanimated';

import type { BallPose } from '@/components/ball';
import type { BallDialHandle } from '@/components/dial/ball-dial';

import type { MomentKind } from './moment-plan';
import type { MomentStep, PlayingMoment } from './use-hole-in-one';

/** Fixed as the moment starts. */
export interface MomentRun {
  id: number;
  kind: MomentKind;
  reduced: boolean;
  /** The dial's live ball, lent for the moment. */
  source: SharedValue<BallPose> | null;
}

export type RunStep = MomentStep | 'ended';

export type MomentStepHandler = (id: number, step: MomentStep | 'started' | 'ended') => void;

/** The moment's React side: borrows the dial's ball, starts once it is still, ends the run. */
export function useMomentRun(
  moment: PlayingMoment | null,
  dial: RefObject<BallDialHandle | null>,
  onStep: MomentStepHandler,
  onOrder?: () => void,
) {
  const reduceMotion = useReducedMotion();
  const [run, setRun] = useState<MomentRun | null>(null);
  const [tappable, setTappable] = useState(false);
  // Touches stop at the layer until the turn passes (the coupon's buttons take them once landed).
  const [passed, setPassed] = useState(false);
  const tapped = useRef(false);
  const ordering = useRef(false);
  const openOrder = useRef(onOrder);
  useEffect(() => {
    openOrder.current = onOrder;
  }, [onOrder]);

  const report = useCallback(
    (id: number, step: RunStep) => {
      if (step === 'wait') setTappable(true);
      if (step === 'passed') setPassed(true);
      if (step === 'ended') {
        setRun(null);
        setTappable(false);
      }
      onStep(id, step);
      if (step === 'dropped' && ordering.current) {
        ordering.current = false;
        openOrder.current?.();
      }
    },
    [onStep],
  );

  const momentId = moment?.id ?? null;
  const seat = moment?.content.seat ?? 0;
  const kind = moment?.kind ?? 'later';
  const announcement = moment?.content.announcement ?? '';
  useEffect(() => {
    if (momentId === null) return;
    let cancelled = false;
    const begin = (source: SharedValue<BallPose> | null) => {
      if (cancelled) return;
      tapped.current = false;
      ordering.current = false;
      setTappable(false);
      setPassed(false);
      setRun({ id: momentId, kind, reduced: reduceMotion, source });
      onStep(momentId, 'started');
      AccessibilityInfo.announceForAccessibility(announcement);
    };
    const handle = dial.current;
    if (handle) handle.lend(seat, begin);
    else begin(null);
    return () => {
      cancelled = true;
    };
    // Reduce Motion is read as the moment starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [momentId]);

  /** The first tap on a coupon button: shuts the buttons and returns the run's id (else null). */
  const takeTap = useCallback(
    (then: 'play' | 'order'): number | null => {
      if (!run || tapped.current) return null;
      tapped.current = true;
      ordering.current = then === 'order';
      setTappable(false);
      return run.id;
    },
    [run],
  );

  return { run, tappable, passed, report, takeTap };
}
