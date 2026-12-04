// The ball's motions, rebuilt from the App walkthrough's pose functions. Each motion is plain data
// (so it can be sent to the UI thread) and `applyMotion` turns it into a pose at a time t, as a
// pure worklet. Every motion starts from the pose the ball is in, so one can interrupt another.

import {
  clamp01,
  easeGlide,
  easeInCubic,
  easeInOutCubic,
  easeOut,
  easeOutBack,
  easeOutCubic,
  easeSpin,
  lerp,
  progress,
  smoothstep,
} from './easing';
import type { BallPose } from './pose';

const TAU = 2 * Math.PI;

/** A spot a ball glides to: centre and diameter, in points. */
export interface BallSpot {
  x: number;
  y: number;
  size: number;
}

/** The little lean and wobble a rising ball's spin axis gets, different each time. */
export interface Wobble {
  /** 1 or -1: which way it spins. */
  direction: number;
  pitch: number;
  roll: number;
}

export type BallMotion =
  /** Your name: floats and sways, logo forward. Runs until another motion starts. */
  | { type: 'sway' }
  /** Pick your ball → Your name: the flat ball turns 3D, rises to its spot with one spin. */
  | { type: 'riseAndSpin'; to: BallSpot; wobble: Wobble }
  /** Back on Your name: glides down to its grid spot, the spin unwinds, it turns flat again. */
  | { type: 'riseBack'; to: BallSpot; wobble: Wobble }
  /**
   * Your name → Your group: one roll, logo first, into its seat, turning into the flat ball. The
   * flat ball's mark prints at `seatMark` (see BallPose).
   */
  | { type: 'toSeat'; to: BallSpot; seatMark?: number }
  /** Your group → Your name: rolls back out of its seat, 3D again. */
  | { type: 'fromSeat'; to: BallSpot }
  /** In round: a putt. The ball tumbles over one or two whole turns about a slightly random axis. */
  | { type: 'spin'; turns: number; heading: number; tilt: number }
  /** In round: rolls sideways along the dial, turning as far as it travels. */
  | { type: 'roll'; distance: number }
  /** Hole in one: a hole opens under the ball, it looks down, looks back at you, and drops in. */
  | { type: 'holeInOne' };

// Pick your ball → Your name (PK_TL, PK_BK in the walkthrough), in seconds.
export const RISE = { fade: [0.02, 0.2], move: 0.36, glide: 0.92, spin: 1.06 } as const;
export const RISE_BACK = { glide: 0.62, spin: 0.7, fadeOut: [0.7, 0.84], end: 0.9 } as const;
/** Your name ↔ Your group (the name screen's go() and back()). */
export const SEAT = { to: 1.0, from: 0.8 } as const;
/** In round: one putt's tumble (hitPlan), and a roll round the dial (the CSS move). */
export const PUTT = { oneTurn: 0.76, twoTurns: 0.98 } as const;
export const ROLL = { duration: 0.76 } as const;
/** Your name's resting pitch: the logo tipped a touch towards you. */
export const NAME_PITCH = 0.06;

/** Hole in one, "the hole opens" (hioFrame). Lengths in ball radii, times in seconds. */
export const HOLE_IN_ONE = {
  /** Cup radius and depth. */
  radius: 1.8,
  depth: 3.8,
  /** The hole pops open, with a little overshoot. */
  openAt: 0.06,
  open: 0.24,
  overshoot: 0.7,
  /** It hangs on the lip: looks down, back up at you, then lets go. */
  hangAt: 0.3,
  hang: 0.74,
  gravity: 110,
  /** Below this the ball is out of sight. */
  goneAt: -2.4,
  /** The hole closes this long after the ball is in, over `close`. */
  closeDelay: 0.1,
  close: 0.24,
} as const;

const RELEASE = HOLE_IN_ONE.hangAt + HOLE_IN_ONE.hang;
/** When the ball is in (its centre 2.3 radii down), measured from the start. */
const HOLE_IN = RELEASE + Math.sqrt((2 * 3.3) / HOLE_IN_ONE.gravity);
const HOLE_SHUT = HOLE_IN + HOLE_IN_ONE.closeDelay;

/** How long a motion runs, in seconds. Infinity for one that runs until replaced. */
export function motionDuration(m: BallMotion): number {
  'worklet';
  switch (m.type) {
    case 'sway':
      return Infinity;
    case 'riseAndSpin':
      return RISE.move + Math.max(RISE.glide, RISE.spin);
    case 'riseBack':
      return RISE_BACK.end;
    case 'toSeat':
      return SEAT.to;
    case 'fromSeat':
      return SEAT.from;
    case 'spin':
      return m.turns >= 2 ? PUTT.twoTurns : PUTT.oneTurn;
    case 'roll':
      return ROLL.duration;
    case 'holeInOne':
      return HOLE_SHUT + HOLE_IN_ONE.close;
  }
}

/** The nearest whole turn to an angle. */
function wholeTurn(angle: number): number {
  'worklet';
  return Math.round(angle / TAU) * TAU;
}

/**
 * Writes the pose at t seconds into motion m, started from pose `s`, into `p`. Fields the motion
 * does not drive keep their start values. Returns true once the motion is over.
 */
export function applyMotion(m: BallMotion, t: number, s: BallPose, p: BallPose): boolean {
  'worklet';
  const end = motionDuration(m);
  const e = Math.min(t, end);
  switch (m.type) {
    case 'sway': {
      // Eases in from wherever the ball was, over 0.4 s.
      const k = smoothstep(0, 0.4, e);
      const base = wholeTurn(s.yaw);
      p.lift = lerp(s.lift, 3 * (1 - Math.cos((TAU * e) / 3.2)), k);
      p.yaw = lerp(s.yaw, base + 0.2 * Math.sin(e * 0.8), k);
      p.pitch = lerp(s.pitch, NAME_PITCH + 0.05 * Math.sin(e * 0.6), k);
      p.roll = lerp(s.roll, 0.05 * Math.sin(e * 0.5), k);
      p.flat = s.flat * (1 - k);
      return false;
    }
    case 'riseAndSpin': {
      const w = m.wobble;
      const q = easeGlide(progress(RISE.move, RISE.move + RISE.glide, e));
      const g = easeSpin(progress(RISE.move, RISE.move + RISE.spin, e));
      const arc = Math.sin(Math.PI * g);
      p.flat = s.flat * (1 - smoothstep(RISE.fade[0], RISE.fade[1], e));
      p.x = lerp(s.x, m.to.x, q);
      p.y = lerp(s.y, m.to.y, q);
      p.size = lerp(s.size, m.to.size, q);
      p.lift = s.lift * (1 - q);
      p.yaw = s.yaw + w.direction * TAU * g;
      p.pitch =
        s.pitch * (1 - g) + w.pitch * arc + 0.05 * Math.sin(3 * Math.PI * g) + NAME_PITCH * q;
      p.roll = s.roll * (1 - g) + w.roll * arc;
      p.shadow = smoothstep(RISE.move + 0.1, RISE.move + RISE.glide, e);
      break;
    }
    case 'riseBack': {
      const w = m.wobble;
      const q = easeGlide(clamp01(e / RISE_BACK.glide));
      const g = easeSpin(clamp01(e / RISE_BACK.spin));
      const arc = Math.sin(Math.PI * g);
      p.x = lerp(s.x, m.to.x, q);
      p.y = lerp(s.y, m.to.y, q);
      p.size = lerp(s.size, m.to.size, q);
      p.lift = s.lift * (1 - q);
      p.yaw = lerp(s.yaw, wholeTurn(s.yaw) - w.direction * TAU, g);
      p.pitch = s.pitch * (1 - g) - w.pitch * 0.6 * arc;
      p.roll = s.roll * (1 - g) - w.roll * 0.6 * arc;
      p.flat = lerp(s.flat, 1, smoothstep(RISE_BACK.fadeOut[0], RISE_BACK.fadeOut[1], e));
      p.shadow = s.shadow * (1 - smoothstep(0, RISE_BACK.glide * 0.85, e));
      break;
    }
    case 'toSeat':
    case 'fromSeat': {
      const toSeat = m.type === 'toSeat';
      const u = clamp01(e / end);
      const k = easeGlide(u);
      const ko = easeOut(u);
      p.x = lerp(s.x, m.to.x, k);
      p.y = lerp(s.y, m.to.y, k);
      p.size = lerp(s.size, m.to.size, k);
      p.lift = s.lift * (1 - k);
      // One whole roll, logo first: the way into the seat, and back out the other way.
      p.yaw = lerp(s.yaw, wholeTurn(s.yaw) + (toSeat ? -TAU : TAU), k);
      p.pitch = lerp(s.pitch, toSeat ? 0 : NAME_PITCH, ko);
      p.roll = lerp(s.roll, 0, ko);
      p.flat = toSeat
        ? lerp(s.flat, 1, smoothstep(0.1, 0.9, u))
        : s.flat * (1 - smoothstep(0.1, 0.9, u));
      if (m.type === 'toSeat') p.seatMark = m.seatMark ?? 1;
      break;
    }
    case 'spin': {
      const u = clamp01(e / end);
      const eased = easeOutCubic(u);
      // A putt mid-tumble carries on about the same axis, so nothing jumps.
      const carrying = Math.abs(s.turnAngle) > 1e-6;
      if (carrying) {
        const to = (Math.floor(s.turnAngle / TAU) + m.turns) * TAU;
        p.turnX = s.turnX;
        p.turnY = s.turnY;
        p.turnZ = s.turnZ;
        p.turnAngle = u >= 1 ? 0 : lerp(s.turnAngle, to, eased);
      } else {
        // The front of the ball travels towards `heading` (0 right, PI / 2 up).
        p.turnX = -Math.sin(m.heading);
        p.turnY = Math.cos(m.heading);
        p.turnZ = m.tilt;
        p.turnAngle = u >= 1 ? 0 : m.turns * TAU * eased;
      }
      // The strike nudges the ball a touch along its heading.
      const nudge = 0.03 * Math.sin(Math.PI * u) * (1 - u) * s.size;
      p.x = s.x + nudge * Math.cos(m.heading);
      p.y = s.y - nudge * Math.sin(m.heading);
      break;
    }
    case 'roll': {
      const k = easeInOutCubic(e / end);
      p.x = s.x + m.distance * k;
      p.yaw = s.yaw + (m.distance / (s.size / 2)) * k;
      break;
    }
    case 'holeInOne': {
      const H = HOLE_IN_ONE;
      const R = H.radius;
      let hole = R * easeOutBack((e - H.openAt) / H.open, H.overshoot);
      if (e >= HOLE_SHUT) hole = R * (1 - easeInCubic((e - HOLE_SHUT) / H.close));
      if (e <= H.openAt) hole = 0;
      const u = e - H.hangAt;
      const look =
        u > 0 && u < H.hang ? 0.6 * smoothstep(0.04, 0.2, u) - 0.75 * smoothstep(0.36, 0.52, u) : 0;
      const fall = Math.max(0, e - RELEASE);
      const sink = Math.max(-H.depth + 1, 1 - 0.5 * H.gravity * fall * fall);
      p.hole = Math.max(0, hole);
      p.sink = sink;
      p.turnX = 1;
      p.turnY = 0;
      p.turnZ = 0;
      p.turnAngle = look;
      p.opacity = sink > H.goneAt ? s.opacity : 0;
      // The shadow stays while the hole is hidden under the ball, and goes as its rim shows.
      p.shadow = s.shadow * (1 - clamp01((p.hole - 0.5) / 0.7)) * clamp01((sink - 0.6) / 0.4);
      if (e >= end) {
        p.hole = 0;
        p.sink = 1;
        p.turnAngle = 0;
      }
      break;
    }
  }
  return t >= end;
}
