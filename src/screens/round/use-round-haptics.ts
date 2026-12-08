import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { roundHaptics, type RoundHaptic } from '@/components/motion/haptics';
import { highlightDuration } from '@/components/ranking/rank-list';
import type { BallId } from '@/domain';
import type { motion as motionTokens } from '@/theme/motion';

import type { RoundPhaseName } from './use-round-phase';

export interface HapticFrame {
  phase: RoundPhaseName;
  hole: number;
  live: BallId | null;
  activeRow: number | null;
}

export interface RoundBeat {
  haptic: RoundHaptic;
  /** Ms from the change to the landing it marks. */
  delay: number;
}

/** Which haptic a change on the hole view earns, timed to land with its motion; null for none. */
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
  if (yours && before.live !== you) {
    const rows =
      before.activeRow === null || now.activeRow === null
        ? 0
        : Math.abs(now.activeRow - before.activeRow);
    const delay = reduced || rows === 0 ? 0 : highlightDuration(rows, motion.highlight);
    return { haptic: 'yourTurn', delay };
  }
  if (now.hole !== before.hole) {
    return { haptic: 'newHole', delay: reduced ? 0 : motion.navRing.number };
  }
  if (now.live !== null && now.live !== before.live) {
    return { haptic: 'turn', delay: reduced ? 0 : motion.dial.travel };
  }
  return null;
}

/** Plays `roundBeat`'s haptics; `quiet` (Scores, Fix a score, a page over the round) plays none. */
export function useRoundHaptics(
  frame: HapticFrame,
  you: BallId | null,
  quiet: boolean,
  motion: typeof motionTokens,
): void {
  const reduced = useReducedMotion();
  const last = useRef(frame);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { phase, hole, live, activeRow } = frame;
  useEffect(() => {
    const now = { phase, hole, live, activeRow };
    const beat = roundBeat(last.current, now, you, motion, reduced);
    last.current = now;
    if (!beat || quiet) return;
    // A newer beat replaces one still on its way, so fast play never stacks buzzes.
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
  }, [activeRow, hole, live, motion, phase, quiet, reduced, you]);

  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );
}
