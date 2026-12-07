// The ball going into the cup on a hole in one, as the App walkthrough's hioFrame draws it ("the
// hole opens", 27 Nov): a hole pops open under the ball, the ball looks down into it, looks back up
// at you, lets go and drops in. Pure worklets on plain numbers, shared by the Hole in one moment
// (src/screens/hole-in-one) and the ball spike's `holeInOne` motion, so both move the same way.
//
// Lengths are in ball radii, times in seconds from the moment the hole starts to open.

import { clamp01, easeInCubic, easeOutBack, smoothstep } from './easing';

export const HOLE_IN_ONE = {
  /** Cup radius and depth (hioPutt's R, DEP). */
  radius: 1.8,
  depth: 3.8,
  /** The hole pops open with a little overshoot, fully open at 0.3 s. */
  openAt: 0.06,
  open: 0.24,
  overshoot: 0.7,
  /** It hangs on the lip: looks down (0.6 rad), back up at you (-0.75), then lets go. */
  hangAt: 0.3,
  hang: 0.74,
  lookDown: 0.6,
  lookUp: 0.75,
  /** Gravity once it lets go (r/s²). */
  gravity: 110,
  /** Its centre this far down counts as in (the ripple), and below `gone` it is out of sight. */
  inDepth: -2.3,
  gone: -2.4,
  /** The hole starts to close this long after the ball is in. */
  closeDelay: 0.1,
  /** Any later hole in one: the hole shuts over this long. */
  close: 0.24,
} as const;

/** When the ball lets go of the lip. */
export const HOLE_RELEASE = HOLE_IN_ONE.hangAt + HOLE_IN_ONE.hang;
/** When the ball is in (its centre 2.3 radii down: the ripple goes out). */
export const HOLE_BALL_IN =
  HOLE_RELEASE + Math.sqrt((2 * (1 - HOLE_IN_ONE.inDepth)) / HOLE_IN_ONE.gravity);
/** When the hole starts to close (the walkthrough's closeAt). */
export const HOLE_CLOSE_AT = HOLE_BALL_IN + HOLE_IN_ONE.closeDelay;

/** The hole's radius while it opens (0 before it starts), in ball radii. */
export function holeOpening(t: number): number {
  'worklet';
  const H = HOLE_IN_ONE;
  if (t <= H.openAt) return 0;
  return H.radius * easeOutBack((t - H.openAt) / H.open, H.overshoot);
}

/** The hole closing: its radius `w` seconds after it starts to, over `duration`. */
export function holeClosing(w: number, duration: number): number {
  'worklet';
  return HOLE_IN_ONE.radius * (1 - easeInCubic(w / duration));
}

/** How far the ball leans to look into the hole and back at you (radians, about view x). */
export function holeLook(t: number): number {
  'worklet';
  const H = HOLE_IN_ONE;
  const u = t - H.hangAt;
  if (u <= 0 || u >= H.hang) return 0;
  return H.lookDown * smoothstep(0.04, 0.2, u) - H.lookUp * smoothstep(0.36, 0.52, u);
}

/**
 * The ball's centre above the ground, in radii: 1 resting on it, falling once it lets go, until it
 * reaches the bottom of the cup (where it is long out of sight; the walkthrough's bounce there is
 * never seen).
 */
export function holeSink(t: number): number {
  'worklet';
  const H = HOLE_IN_ONE;
  const fall = Math.max(0, t - HOLE_RELEASE);
  return Math.max(1 - H.depth, 1 - 0.5 * H.gravity * fall * fall);
}

/**
 * The ball's soft shadow: it stays while the hole is still hidden under the ball, and goes as the
 * rim shows and the ball sinks.
 */
export function holeShadow(hole: number, sink: number): number {
  'worklet';
  return (1 - clamp01((hole - 0.5) / 0.7)) * clamp01((sink - 0.6) / 0.4);
}
