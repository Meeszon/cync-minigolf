import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useReducedMotion, type SharedValue } from 'react-native-reanimated';

import { announce } from '@/components/announce';
import type { BallPose } from '@/components/ball';
import type { BallDialHandle } from '@/components/dial/ball-dial';

import type { MomentKind } from './moment-plan';
import type { MomentStep, PlayingMoment } from './use-hole-in-one';

export interface MomentRun {
  id: number;
  kind: MomentKind;
  reduced: boolean;
  source: SharedValue<BallPose> | null;
}

export type RunStep = MomentStep | 'ended';

export type MomentStepHandler = (id: number, step: MomentStep | 'started' | 'ended') => void;

export function useMomentRun(
  moment: PlayingMoment | null,
  dial: RefObject<BallDialHandle | null>,
  onStep: MomentStepHandler,
) {
  const reduceMotion = useReducedMotion();
  const [run, setRun] = useState<MomentRun | null>(null);
  const [tappable, setTappable] = useState(false);
  const [passed, setPassed] = useState(false);
  const tapped = useRef(false);

  const report = useCallback(
    (id: number, step: RunStep) => {
      if (step === 'wait') setTappable(true);
      if (step === 'passed') setPassed(true);
      if (step === 'ended') {
        setRun(null);
        setTappable(false);
      }
      onStep(id, step);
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
      setTappable(false);
      setPassed(false);
      setRun({ id: momentId, kind, reduced: reduceMotion, source });
      onStep(momentId, 'started');
      announce(announcement);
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

  const takeTap = useCallback((): number | null => {
    if (!run || tapped.current) return null;
    tapped.current = true;
    setTappable(false);
    return run.id;
  }, [run]);

  return { run, tappable, passed, report, takeTap };
}
