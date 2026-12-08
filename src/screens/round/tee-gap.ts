import { cubicBezier } from '@/components/ball/easing';
import type { motion as motionTokens } from '@/theme/motion';

import type { RoundPhaseName } from './use-round-phase';
import type { TeeCue } from './use-tee-cue';

/** CSS ease-out, applied per keyframe step as a CSS animation does. */
export function teeEaseOut(x: number): number {
  'worklet';
  return cubicBezier(0, 0, 0.58, 1, x);
}

/**
 * What the tee is doing, for the dial's gap round it. notStarted: there from the start; firstTee:
 * the round's first ball lands on it; waiting: it fades in on the empty spot; landing: a ball lands
 * on it; closed: none.
 */
export type GapMode = 'notStarted' | 'firstTee' | 'waiting' | 'landing' | 'closed';

export function gapMode(phase: RoundPhaseName, cue: TeeCue, flash: boolean): GapMode {
  if (phase !== 'live') return flash ? 'firstTee' : 'notStarted';
  return cue === 'off' ? 'closed' : cue;
}

/** 1 is the full gap. `curve`: the tee's fade in (`in`, `teeWait.easing`) or `teeEaseOut` (`out`). */
export interface GapMove {
  to: 0 | 1;
  delay: number;
  duration: number;
  curve: 'in' | 'out';
}

/** The gap opens with the waiting tee and shuts under the ball rolling in; null: leave it be. */
export function gapMove(
  from: GapMode | null,
  to: GapMode,
  reduceMotion: boolean,
  motion: typeof motionTokens,
): GapMove | null {
  if (from === to) return null;
  const { teeWait, reducedFade, dial } = motion;
  switch (to) {
    case 'notStarted':
      return { to: 1, delay: 0, duration: 0, curve: 'in' };
    case 'waiting':
      return {
        to: 1,
        // Coming back from a landing the tee is still there; otherwise it fades in anew.
        delay: reduceMotion || from === 'landing' ? 0 : teeWait.delay,
        duration: reduceMotion ? reducedFade : teeWait.fade,
        curve: 'in',
      };
    case 'firstTee':
    case 'landing':
      // The ball rolls in as the mode starts: shut exactly as it lands, so never open under it.
      return reduceMotion
        ? { to: 0, delay: 0, duration: 0, curve: 'out' }
        : { to: 0, delay: dial.travel - teeWait.close, duration: teeWait.close, curve: 'out' };
    case 'closed':
      if (from === 'firstTee' || from === 'landing') return null;
      return reduceMotion || from === null
        ? { to: 0, delay: 0, duration: 0, curve: 'out' }
        : { to: 0, delay: 0, duration: teeWait.close, curve: 'out' };
  }
}

/** Where the gap starts when the round screen comes in; `gapMove` from null takes it on. */
export function gapStart(mode: GapMode): 0 | 1 {
  return mode === 'waiting' || mode === 'closed' ? 0 : 1;
}
