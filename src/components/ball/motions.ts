// Plain data, so a motion can cross to the UI thread.

import {
  clamp01,
  easeGlide,
  easeOut,
  easeSpin,
  lerp,
  progress,
  smoothstep,
} from '../motion/easing';
import type { BallPose } from './pose';

const TAU = 2 * Math.PI;

export interface BallSpot {
  x: number;
  y: number;
  size: number;
}

export interface Wobble {
  direction: number;
  pitch: number;
  roll: number;
}

export type BallMotion =
  | { type: 'sway' }
  | { type: 'riseAndSpin'; to: BallSpot; wobble: Wobble }
  | { type: 'riseBack'; to: BallSpot; wobble: Wobble }
  | { type: 'toSeat'; to: BallSpot; seatMark?: number }
  | { type: 'fromSeat'; to: BallSpot };

const RISE = { fade: [0.02, 0.2], move: 0.36, glide: 0.92, spin: 1.06 } as const;
export const RISE_BACK = { glide: 0.62, spin: 0.7, fadeOut: [0.7, 0.84], end: 0.9 } as const;
export const SEAT = { to: 1.0, from: 0.8 } as const;
export const NAME_PITCH = 0.06;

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
  }
}

function wholeTurn(angle: number): number {
  'worklet';
  return Math.round(angle / TAU) * TAU;
}

export function applyMotion(m: BallMotion, t: number, s: BallPose, p: BallPose): boolean {
  'worklet';
  const end = motionDuration(m);
  const e = Math.min(t, end);
  switch (m.type) {
    case 'sway': {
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
      p.yaw = lerp(s.yaw, wholeTurn(s.yaw) + (toSeat ? -TAU : TAU), k);
      p.pitch = lerp(s.pitch, toSeat ? 0 : NAME_PITCH, ko);
      p.roll = lerp(s.roll, 0, ko);
      p.flat = toSeat
        ? lerp(s.flat, 1, smoothstep(0.1, 0.9, u))
        : s.flat * (1 - smoothstep(0.1, 0.9, u));
      if (m.type === 'toSeat') p.seatMark = m.seatMark ?? 1;
      break;
    }
  }
  return t >= end;
}
