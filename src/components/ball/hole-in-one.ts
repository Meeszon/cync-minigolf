// Lengths in ball radii, times in seconds from when the hole starts to open.

import { clamp01, easeInCubic, easeOutBack, smoothstep } from '../motion/easing';

export const HOLE_IN_ONE = {
  radius: 1.8,
  depth: 3.8,
  openAt: 0.06,
  open: 0.24,
  overshoot: 0.7,
  /** It hangs on the lip, looks down into the hole and back up at you, then lets go. */
  hangAt: 0.3,
  hang: 0.74,
  lookDown: 0.6,
  lookUp: 0.75,
  /** Radii per second squared. */
  gravity: 110,
  /** Its centre this far down counts as in; below `gone` it is out of sight. */
  inDepth: -2.3,
  gone: -2.4,
  closeDelay: 0.1,
  close: 0.24,
} as const;

export const HOLE_RELEASE = HOLE_IN_ONE.hangAt + HOLE_IN_ONE.hang;
export const HOLE_BALL_IN =
  HOLE_RELEASE + Math.sqrt((2 * (1 - HOLE_IN_ONE.inDepth)) / HOLE_IN_ONE.gravity);
export const HOLE_CLOSE_AT = HOLE_BALL_IN + HOLE_IN_ONE.closeDelay;

export function holeOpening(t: number): number {
  'worklet';
  const H = HOLE_IN_ONE;
  if (t <= H.openAt) return 0;
  return H.radius * easeOutBack((t - H.openAt) / H.open, H.overshoot);
}

export function holeClosing(w: number, duration: number): number {
  'worklet';
  return HOLE_IN_ONE.radius * (1 - easeInCubic(w / duration));
}

/** Radians about view x. */
export function holeLook(t: number): number {
  'worklet';
  const H = HOLE_IN_ONE;
  const u = t - H.hangAt;
  if (u <= 0 || u >= H.hang) return 0;
  return H.lookDown * smoothstep(0.04, 0.2, u) - H.lookUp * smoothstep(0.36, 0.52, u);
}

/** The ball's centre above the ground: 1 resting on it, then falling to the cup's bottom. */
export function holeSink(t: number): number {
  'worklet';
  const H = HOLE_IN_ONE;
  const fall = Math.max(0, t - HOLE_RELEASE);
  return Math.max(1 - H.depth, 1 - 0.5 * H.gravity * fall * fall);
}

/** The ball's shadow stays while the hole is hidden under the ball, and goes as it sinks. */
export function holeShadow(hole: number, sink: number): number {
  'worklet';
  return (1 - clamp01((hole - 0.5) / 0.7)) * clamp01((sink - 0.6) / 0.4);
}
