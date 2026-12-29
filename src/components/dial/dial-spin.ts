import type { SpinHaptic } from '../motion/haptics';

import type { Quat } from '../ball/sphere';
import {
  glideSpinHome,
  grabSpin,
  isSpinAtRest,
  resetSpin,
  restingSpin,
  spinVelocity,
  stepSpin,
  type SpinState,
} from '../ball/spin';
import { resetFeel, restingFeel, stepFeel, type SpinFeel } from '../ball/spin-feel';
import { startRoll, startSpin, type DialTrack } from './dial-motion';

export const DIAL_SPIN = { friction: 1.6, handBack: 0.3 } as const;

export interface DialSpin {
  seat: number;
  spin: SpinState;
  feel: SpinFeel;
  steppedAt: number;
  glideFrom: number;
}

export function restingDialSpin(): DialSpin {
  return { seat: -1, spin: restingSpin(), feel: restingFeel(), steppedAt: -1, glideFrom: -1 };
}

export function clearDialSpin(d: DialSpin): void {
  'worklet';
  resetSpin(d.spin);
  resetFeel(d.feel);
  d.steppedAt = -1;
}

export function isSpun(d: DialSpin, seat: number): boolean {
  'worklet';
  return d.seat === seat && !isSpinAtRest(d.spin);
}

export function spunTurn(d: DialSpin, seat: number): Quat | null {
  'worklet';
  return isSpun(d, seat) ? d.spin.q : null;
}

export function grabDialSpin(d: DialSpin, seat: number, now: number): void {
  'worklet';
  if (d.seat !== seat) clearDialSpin(d);
  d.seat = seat;
  grabSpin(d.spin, now);
}

export function takeOver(d: DialSpin, seat: number, seconds: number): void {
  'worklet';
  if (!isSpun(d, seat)) return;
  if (seconds <= 0) {
    clearDialSpin(d);
    return;
  }
  const { spin } = d;
  if (spin.glide && spin.glide.t > 0) return;
  spin.w = spinVelocity(spin);
  glideSpinHome(spin, seconds);
  d.glideFrom = d.steppedAt;
}

export function stepDialSpin(d: DialSpin, now: number, seconds: number): SpinHaptic | null {
  'worklet';
  const { spin } = d;
  if (isSpinAtRest(spin)) return null;
  if (spin.glide) {
    if (d.glideFrom < 0) d.glideFrom = now;
    // On the clock, as the dial's rolls are, so both end together on a slow frame too.
    spin.glide.t = (now - d.glideFrom) / 1000;
    stepSpin(spin, 0);
  } else {
    stepSpin(spin, seconds, DIAL_SPIN.friction);
  }
  d.steppedAt = now;
  const haptic = stepFeel(d.feel, spin, seconds);
  if (isSpinAtRest(spin)) clearDialSpin(d);
  return haptic;
}

function headingAlong(d: DialSpin, seat: number, heading: number): number {
  'worklet';
  if (!isSpun(d, seat)) return heading;
  const w = spinVelocity(d.spin);
  const against = w[1] * Math.cos(heading) - w[0] * Math.sin(heading) < 0;
  return against ? heading + Math.PI : heading;
}

export function rollAway(
  t: DialTrack,
  d: DialSpin,
  seat: number,
  angle: number,
  yaw: number,
  restShift: number,
  duration: number,
): void {
  'worklet';
  startRoll(t, angle, yaw, restShift, duration);
  takeOver(d, seat, duration / 1000);
}

export function strike(
  t: DialTrack,
  d: DialSpin,
  seat: number,
  turns: number,
  heading: number,
  tilt: number,
  duration: number,
  nudge: number,
): void {
  'worklet';
  startSpin(t, turns, headingAlong(d, seat, heading), tilt, duration, nudge);
  takeOver(d, seat, duration / 1000);
}

export function seatInSpot(tracks: readonly DialTrack[]): number {
  'worklet';
  return tracks.findIndex((t) => !t.rolling && t.angle % 360 === 0);
}

export function canGrab(t: DialTrack): boolean {
  'worklet';
  return !t.rolling && !t.spinning && t.pending <= 0;
}
