import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { roundHaptics, type RoundHaptic } from '@/components/motion/haptics';
import type { BallId } from '@/domain';
import type { motion as motionTokens } from '@/theme/motion';

import type { RoundPhaseName } from './use-round-phase';

export interface HapticFrame {
  phase: RoundPhaseName;
  hole: number;
  live: BallId | null;
  onTee: boolean;
}

interface RoundBeat {
  haptic: RoundHaptic;
  delay: number;
}

export function roundBeat(
  before: HapticFrame,
  now: HapticFrame,
  you: BallId | null,
  motion: typeof motionTokens,
  reduced: boolean,
): RoundBeat | null {
  const yours = you !== null && now.live === you;
  if (before.phase === 'wait' && now.phase === 'landing') {
    const delay = reduced ? 0 : motion.start.roll + motion.dial.travel;
    return { haptic: yours ? 'yourTurn' : 'landing', delay };
  }
  if (now.phase !== 'live' || before.phase !== 'live') return null;
  const rollsIn = now.live !== null && now.onTee && (!before.onTee || now.live !== before.live);
  const rolled = reduced ? 0 : motion.dial.travel;
  if (yours && rollsIn) return { haptic: 'yourTurn', delay: rolled };
  if (now.hole !== before.hole) {
    return { haptic: 'newHole', delay: reduced ? 0 : motion.navRing.number };
  }
  if (rollsIn) return { haptic: 'turn', delay: rolled };
  return null;
}

export function useRoundHaptics(
  frame: HapticFrame,
  you: BallId | null,
  quiet: boolean,
  motion: typeof motionTokens,
): void {
  const reduced = useReducedMotion();
  const last = useRef(frame);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { phase, hole, live, onTee } = frame;
  useEffect(() => {
    const now = { phase, hole, live, onTee };
    const beat = roundBeat(last.current, now, you, motion, reduced);
    last.current = now;
    if (quiet && pending.current) {
      clearTimeout(pending.current);
      pending.current = null;
    }
    if (!beat || quiet) return;
    if (pending.current) clearTimeout(pending.current);
    const play = roundHaptics[beat.haptic];
    if (beat.delay === 0) {
      pending.current = null;
      play();
      return;
    }
    pending.current = setTimeout(() => {
      pending.current = null;
      play();
    }, beat.delay);
  }, [hole, live, motion, onTee, phase, quiet, reduced, you]);

  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );
}
