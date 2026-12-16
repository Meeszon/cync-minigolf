import { motion } from '@/theme/motion';

import { clamp01, cubicBezier, easeInOutCubic, easeOutCubic } from '../motion/easing';

const TAU = 2 * Math.PI;
const [M1, M2, M3, M4] = motion.easing.move;

export interface DialTrack {
  angle: number;
  yaw: number;
  rollFrom: number;
  rollTo: number;
  yawFrom: number;
  yawTo: number;
  rollStart: number;
  rollDuration: number;
  rolling: boolean;
  axisX: number;
  axisY: number;
  axisZ: number;
  turn: number;
  turnFrom: number;
  turnTo: number;
  heading: number;
  spinStart: number;
  spinDuration: number;
  spinning: boolean;
  nudge: number;
  nudgeK: number;
  pending: number;
  batch: number;
  armed: boolean;
}

export function newTrack(angle: number, yaw: number): DialTrack {
  return {
    angle,
    yaw,
    rollFrom: angle,
    rollTo: angle,
    yawFrom: yaw,
    yawTo: yaw,
    rollStart: -1,
    rollDuration: 0,
    rolling: false,
    axisX: 1,
    axisY: 0,
    axisZ: 0,
    turn: 0,
    turnFrom: 0,
    turnTo: 0,
    heading: 0,
    spinStart: -1,
    spinDuration: 0,
    spinning: false,
    nudge: 0,
    nudgeK: 0.03,
    pending: 0,
    batch: 0,
    armed: true,
  };
}

export function placeTrack(t: DialTrack, angle: number, yaw: number): void {
  'worklet';
  t.angle = angle;
  t.yaw = yaw;
  t.rolling = false;
  t.spinning = false;
  t.turn = 0;
  t.nudge = 0;
}

export function startRoll(
  t: DialTrack,
  angle: number,
  yaw: number,
  restShift: number,
  duration: number,
): void {
  'worklet';
  t.rollFrom = t.angle;
  t.rollTo = angle;
  t.yawFrom = t.yaw + restShift;
  t.yawTo = yaw;
  t.rollStart = -1;
  t.rollDuration = duration;
  t.rolling = true;
}

export function startSpin(
  t: DialTrack,
  turns: number,
  heading: number,
  tilt: number,
  duration: number,
  nudge: number,
): void {
  'worklet';
  if (t.spinning && Math.abs(t.turn) > 1e-6) {
    t.turnFrom = t.turn;
    t.turnTo = (Math.floor(t.turn / TAU) + turns) * TAU;
    while (t.turnTo - t.turn < 0.75 * TAU) t.turnTo += TAU;
  } else {
    t.axisX = -Math.sin(heading);
    t.axisY = Math.cos(heading);
    t.axisZ = tilt;
    t.turnFrom = 0;
    t.turnTo = turns * TAU;
    t.heading = heading;
  }
  t.nudgeK = nudge;
  t.spinStart = -1;
  t.spinDuration = duration;
  t.spinning = true;
}

export function stepTrack(t: DialTrack, now: number): boolean {
  'worklet';
  if (t.rolling) {
    if (t.rollStart < 0) t.rollStart = now;
    const u = t.rollDuration > 0 ? clamp01((now - t.rollStart) / t.rollDuration) : 1;
    t.angle = t.rollFrom + (t.rollTo - t.rollFrom) * cubicBezier(M1, M2, M3, M4, u);
    t.yaw = t.yawFrom + (t.yawTo - t.yawFrom) * easeInOutCubic(u);
    if (u >= 1) {
      t.angle = t.rollTo;
      t.yaw = t.yawTo;
      t.rolling = false;
    }
  }
  if (t.spinning) {
    if (t.spinStart < 0) t.spinStart = now;
    const u = t.spinDuration > 0 ? clamp01((now - t.spinStart) / t.spinDuration) : 1;
    t.turn = t.turnFrom + (t.turnTo - t.turnFrom) * easeOutCubic(u);
    t.nudge = t.nudgeK * Math.sin(Math.PI * u) * (1 - u);
    if (u >= 1) {
      t.turn = 0;
      t.nudge = 0;
      t.spinning = false;
    }
  }
  return t.rolling || t.spinning;
}

const PRINT_AWAY = -0.5;

export function printGate(
  t: DialTrack,
  facing: number,
  inSight: boolean,
): 'next' | 'all' | 'tumble' | 'wait' {
  'worklet';
  if (facing > 0) t.armed = true;
  if (t.pending <= 0) return 'wait';
  if (!inSight) return 'all';
  if (t.armed && facing < PRINT_AWAY) {
    t.armed = false;
    return 'next';
  }
  if (!t.rolling && !t.spinning) return 'tumble';
  return 'wait';
}
