import { cubicBezierAt } from '@/components/motion/easing';
import { motion as motionTokens } from '@/theme/motion';

import type { RoundPhaseName } from '../use-round-phase';
import type { TeeCue } from './use-tee-cue';

const CSS_EASE_OUT = motionTokens.cssEaseOut;

function teeEaseOut(x: number): number {
  'worklet';
  return cubicBezierAt(CSS_EASE_OUT, x);
}

export const TEE_FLASH = { hold: 0.55, peak: 0.7 } as const;

export function flashGone(ring: number): number {
  'worklet';
  const { peak } = TEE_FLASH;
  return ring <= peak ? 0 : teeEaseOut(Math.min(1, (ring - peak) / (1 - peak)));
}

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

export function gapOpen(shown: number, ring: number): number {
  'worklet';
  return shown * (1 - flashGone(ring));
}

export type TeeMode = 'notStarted' | 'firstTee' | 'waiting' | 'landing' | 'closed';

export function teeMode(phase: RoundPhaseName, cue: TeeCue): TeeMode {
  if (phase !== 'live') return phase === 'landing' ? 'firstTee' : 'notStarted';
  return cue === 'off' ? 'closed' : cue;
}

export interface TeeTiming {
  from?: number;
  to: 0 | 1;
  delay: number;
  duration: number;
}

interface TeeMove {
  shown: TeeTiming | null;
  ring: TeeTiming | null;
}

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
      return reduceMotion
        ? { shown: { to: 0, delay: 0, duration: reducedFade }, ring: null }
        : {
            shown: null,
            ring: {
              from: 0,
              to: 1,
              delay: to === 'firstTee' ? start.roll : 0,
              duration: start.ring,
            },
          };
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

export function teeStart(mode: TeeMode): 0 | 1 {
  return mode === 'notStarted' ? 1 : 0;
}
