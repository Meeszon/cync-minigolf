// The tee and the dial's gap round it are one thing, driven by two values: `shown` (its fade, 0–1)
// and `ring` (0–1 through the landing flash). The gap is read off both, so it can never drift.

import { cubicBezier } from '@/components/ball/easing';
import type { motion as motionTokens } from '@/theme/motion';

import type { RoundPhaseName } from './use-round-phase';
import type { TeeCue } from './use-tee-cue';

/** CSS ease-out, applied per keyframe step as a CSS animation does. */
export function teeEaseOut(x: number): number {
  'worklet';
  return cubicBezier(0, 0, 0.58, 1, x);
}

/** The landing flash, as parts of its run: it holds until `hold`, peaks at `peak`, then fades out. */
export const TEE_FLASH = { hold: 0.55, peak: 0.7 } as const;

/** How far the flash has taken the tee away, 0–1. */
export function flashGone(ring: number): number {
  'worklet';
  const { peak } = TEE_FLASH;
  return ring <= peak ? 0 : teeEaseOut(Math.min(1, (ring - peak) / (1 - peak)));
}

/** The ring's stroke; `base` is its resting opacity, `width` and `landed` its strokes. */
export function ringStroke(
  shown: number,
  ring: number,
  base: number,
  width: number,
  landed: number,
): { strokeOpacity: number; strokeWidth: number } {
  'worklet';
  const { hold, peak } = TEE_FLASH;
  if (ring <= hold) return { strokeOpacity: shown * base, strokeWidth: width };
  if (ring <= peak) {
    const k = teeEaseOut((ring - hold) / (peak - hold));
    return {
      strokeOpacity: shown * (base + (1 - base) * k),
      strokeWidth: width + (landed - width) * k,
    };
  }
  return { strokeOpacity: shown * (1 - flashGone(ring)), strokeWidth: landed };
}

/** How much of the dial's gap is open: in with the tee's fade, shut with the flash's fade out. */
export function gapOpen(shown: number, ring: number): number {
  'worklet';
  return shown * (1 - flashGone(ring));
}

/**
 * notStarted: there from the start; firstTee: the round's first ball lands on it; waiting: it comes
 * in on the empty spot; landing: a ball lands on it; closed: none.
 */
export type TeeMode = 'notStarted' | 'firstTee' | 'waiting' | 'landing' | 'closed';

export function teeMode(phase: RoundPhaseName, cue: TeeCue, flash: boolean): TeeMode {
  if (phase !== 'live') return flash ? 'firstTee' : 'notStarted';
  return cue === 'off' ? 'closed' : cue;
}

/** `from`: jump there first. `shown` eases out (CSS), `ring` runs linear (the flash eases per step). */
export interface TeeTiming {
  from?: number;
  to: 0 | 1;
  delay: number;
  duration: number;
}

/** null leaves that value's move in flight alone. */
export interface TeeMove {
  shown: TeeTiming | null;
  ring: TeeTiming | null;
}

/**
 * The tee comes in with who's up, as the ball that played clears the spot, and goes with the
 * landing flash. `now` is how much of it shows (`gapOpen`), so an interruption carries on from there.
 */
export function teeMove(
  from: TeeMode | null,
  to: TeeMode,
  reduceMotion: boolean,
  motion: typeof motionTokens,
  now: number,
): TeeMove | null {
  if (from === to) return null;
  const { turnLabel, reducedFade, start, tee } = motion;
  const instant = (value: 0 | 1): TeeTiming => ({ to: value, delay: 0, duration: 0 });
  switch (to) {
    case 'notStarted':
      return { shown: instant(1), ring: instant(0) };
    case 'waiting':
      // From what shows: a finished flash leaves `shown` at 1 with nothing visible.
      return {
        shown: {
          from: now,
          to: 1,
          delay: reduceMotion ? 0 : turnLabel.delay,
          duration: reduceMotion ? reducedFade : turnLabel.duration,
        },
        ring: instant(0),
      };
    case 'firstTee':
    case 'landing':
      // Reduce Motion: no flash, it fades as the ball jumps in.
      return reduceMotion
        ? { shown: { to: 0, delay: 0, duration: reducedFade }, ring: null }
        : { shown: null, ring: { from: 0, to: 1, delay: 0, duration: start.ring } };
    case 'closed':
      if (from === 'firstTee' || from === 'landing') return null;
      return {
        shown: {
          to: 0,
          delay: 0,
          duration: from === null ? 0 : reduceMotion ? reducedFade : tee.out,
        },
        ring: null,
      };
  }
}

/** How much the tee shows when the round screen comes in; `teeMove` from null takes it on. */
export function teeStart(mode: TeeMode): 0 | 1 {
  return mode === 'notStarted' ? 1 : 0;
}
