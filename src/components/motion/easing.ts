import { Easing, ReduceMotion } from 'react-native-reanimated';

import { motion, type Bezier } from '@/theme/motion';

export function bezier([x1, y1, x2, y2]: Bezier) {
  return Easing.bezier(x1, y1, x2, y2);
}

/**
 * For timings whose code already handles Reduce Motion itself: Reanimated's default would skip
 * them, turning reduced fades into jumps.
 */
export const evenWhenReduced = { reduceMotion: ReduceMotion.Never } as const;

// The maths below are pure worklets: they run on the UI thread every frame, and in unit tests.

export function clamp01(x: number): number {
  'worklet';
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function lerp(a: number, b: number, k: number): number {
  'worklet';
  return a + (b - a) * k;
}

export function smoothstep(a: number, b: number, x: number): number {
  'worklet';
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
}

export function progress(a: number, b: number, x: number): number {
  'worklet';
  return clamp01((x - a) / (b - a));
}

/** A CSS cubic-bezier evaluated at x, solving for the curve parameter with Newton steps. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  'worklet';
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let t = x;
  for (let i = 0; i < 8; i++) {
    const u = 1 - t;
    const fx = 3 * x1 * t * u * u + 3 * x2 * t * t * u + t * t * t - x;
    const dx = 3 * x1 * u * u + 6 * (x2 - x1) * t * u + 3 * (1 - x2) * t * t;
    if (Math.abs(fx) < 1e-5 || Math.abs(dx) < 1e-6) break;
    t = clamp01(t - fx / dx);
  }
  const u = 1 - t;
  return 3 * y1 * t * u * u + 3 * y2 * t * t * u + t * t * t;
}

/** `cubicBezier` for a curve given as its control points. */
export function cubicBezierAt(curve: Bezier, x: number): number {
  'worklet';
  return cubicBezier(curve[0], curve[1], curve[2], curve[3], x);
}

const OUT = motion.easing.out;

/** Leaves at once, lands soft. */
export function easeGlide(x: number): number {
  'worklet';
  return cubicBezier(0.5, 0, 0.18, 1, x);
}

/** Settles just after easeGlide. */
export function easeSpin(x: number): number {
  'worklet';
  return cubicBezier(0.38, 0, 0.12, 1, x);
}

export function easeOut(x: number): number {
  'worklet';
  return cubicBezierAt(OUT, x);
}

export function easeOutCubic(x: number): number {
  'worklet';
  const u = clamp01(x);
  return 1 - (1 - u) * (1 - u) * (1 - u);
}

export function easeInCubic(x: number): number {
  'worklet';
  const u = clamp01(x);
  return u * u * u;
}

export function easeInOutCubic(x: number): number {
  'worklet';
  const u = clamp01(x);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

/** Ease-out with an overshoot of strength k. */
export function easeOutBack(x: number, k: number): number {
  'worklet';
  const u = clamp01(x);
  const c = k + 1;
  return 1 + c * Math.pow(u - 1, 3) + k * Math.pow(u - 1, 2);
}
