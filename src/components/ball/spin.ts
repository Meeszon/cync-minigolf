import {
  QUAT_IDENTITY,
  quatFromVector,
  quatInverse,
  quatMultiply,
  quatNormalize,
  quatToVector,
  type Quat,
  type Vec3,
} from './sphere';
import type { BallPose } from './pose';

const TAU = 2 * Math.PI;

export const SPIN = {
  maxSpeed: 20,
  friction: 0.95,
  settleSpeed: 0.65,
  stiffness: 13,
  damping: 2 * Math.sqrt(13),
  lag: 16,
  holdMs: 90,
  maxStep: 0.033,
  minMoveGap: 0.008,
} as const;

interface HomeGlide {
  t: number;
  duration: number;
  axis: Vec3;
  speed: number;
  turns: number;
  from: Vec3;
}

export interface SpinState {
  dragging: boolean;
  movedAt: number;
  q: Quat;
  target: Quat;
  w: Vec3;
  settling: boolean;
  longWay: boolean;
  glide: HomeGlide | null;
  rolled: number;
}

export function restingSpin(): SpinState {
  'worklet';
  return {
    dragging: false,
    movedAt: 0,
    q: [...QUAT_IDENTITY],
    target: [...QUAT_IDENTITY],
    w: [0, 0, 0],
    settling: false,
    longWay: false,
    glide: null,
    rolled: 0,
  };
}

export function isSpinAtRest(s: SpinState): boolean {
  'worklet';
  return (
    !s.dragging &&
    !s.glide &&
    s.q[0] === 1 &&
    s.q[1] === 0 &&
    s.q[2] === 0 &&
    s.q[3] === 0 &&
    s.w[0] === 0 &&
    s.w[1] === 0 &&
    s.w[2] === 0
  );
}

export function resetSpin(s: SpinState): void {
  'worklet';
  Object.assign(s, restingSpin());
}

export function grabSpin(s: SpinState, now: number): void {
  'worklet';
  if (s.glide) return;
  s.dragging = true;
  s.movedAt = now;
  s.w = [0, 0, 0];
  s.settling = false;
  s.target = [...s.q];
}

const clampSpeed = (v: number) => {
  'worklet';
  return Math.max(-SPIN.maxSpeed, Math.min(SPIN.maxSpeed, v));
};

export function dragSpin(s: SpinState, dx: number, dy: number, radius: number, now: number): void {
  'worklet';
  if (!s.dragging || radius <= 0) return;
  const dt = Math.max(SPIN.minMoveGap, (now - s.movedAt) / 1000);
  s.movedAt = now;
  const turn: Vec3 = [dy / radius, dx / radius, 0];
  s.target = quatNormalize(quatMultiply(quatFromVector(turn), s.target));
  s.w = [
    clampSpeed(0.5 * s.w[0] + (0.5 * turn[0]) / dt),
    clampSpeed(0.5 * s.w[1] + (0.5 * turn[1]) / dt),
    clampSpeed(0.5 * s.w[2] + (0.5 * turn[2]) / dt),
  ];
}

export function releaseSpin(s: SpinState, now: number): void {
  'worklet';
  if (!s.dragging) return;
  s.dragging = false;
  if (now - s.movedAt > SPIN.holdMs) s.w = [0, 0, 0];
}

const dot = (a: Vec3, b: Vec3) => {
  'worklet';
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
};

const length = (v: Vec3) => {
  'worklet';
  return Math.hypot(v[0], v[1], v[2]);
};

const scaled = (v: Vec3, k: number): Vec3 => {
  'worklet';
  return [v[0] * k, v[1] * k, v[2] * k];
};

function turnBy(s: SpinState, v: Vec3): void {
  'worklet';
  s.q = quatNormalize(quatMultiply(quatFromVector(v), s.q));
  s.rolled += length(v);
}

function behindFinger(s: SpinState): Vec3 {
  'worklet';
  return quatToVector(quatMultiply(s.target, quatInverse(s.q)));
}

export function spinVelocity(s: SpinState): Vec3 {
  'worklet';
  return s.dragging ? scaled(behindFinger(s), SPIN.lag) : s.w;
}

export function awayFromHome(s: SpinState): number {
  'worklet';
  return length(quatToVector(s.q));
}

function stepGlide(s: SpinState, dt: number): void {
  'worklet';
  const g = s.glide;
  if (!g) return;
  g.t += dt;
  const u = Math.min(1, g.t / g.duration);
  const k = u * u * (3 - 2 * u);
  const a =
    g.speed * g.duration * (u - 2 * u * u + u * u * u) + g.turns * (3 * u * u - 2 * u * u * u);
  s.q = quatNormalize(
    quatMultiply(quatFromVector(scaled(g.axis, a)), quatFromVector(scaled(g.from, 1 - k))),
  );
  if (u >= 1) resetSpin(s);
}

export function stepSpin(s: SpinState, seconds: number, friction?: number): void {
  'worklet';
  const dt = Math.min(SPIN.maxStep, seconds);
  if (s.glide) {
    stepGlide(s, dt);
    return;
  }
  if (s.dragging) {
    turnBy(s, scaled(behindFinger(s), 1 - Math.exp(-SPIN.lag * dt)));
    return;
  }
  if (isSpinAtRest(s)) return;
  const speed = length(s.w);
  if (!s.settling && speed > SPIN.settleSpeed) {
    s.w = scaled(s.w, Math.exp(-(friction ?? SPIN.friction) * dt));
    turnBy(s, scaled(s.w, dt));
    return;
  }
  let home = quatToVector(s.q);
  if (!s.settling) s.longWay = speed > 0.25 && dot(s.w, home) > 0;
  s.settling = true;
  const angle = length(home);
  if (s.longWay) {
    if (dot(s.w, home) <= 0 || angle < 1e-6) s.longWay = false;
    else home = scaled(home, (angle - TAU) / angle);
  }
  s.w = [
    s.w[0] + (-SPIN.stiffness * home[0] - SPIN.damping * s.w[0]) * dt,
    s.w[1] + (-SPIN.stiffness * home[1] - SPIN.damping * s.w[1]) * dt,
    s.w[2] + (-SPIN.stiffness * home[2] - SPIN.damping * s.w[2]) * dt,
  ];
  turnBy(s, scaled(s.w, dt));
  if (!s.longWay && length(quatToVector(s.q)) < 0.0005 && length(s.w) < 0.01) resetSpin(s);
}

export function glideSpinHome(s: SpinState, seconds: number): void {
  'worklet';
  const speed = length(s.w);
  const spinning = speed > 0.3;
  let turns = Math.round((speed * seconds * 0.5) / TAU);
  if (spinning && TAU * turns < (speed * seconds) / 3) turns++;
  s.dragging = false;
  s.glide = {
    t: 0,
    duration: Math.max(0.001, seconds),
    axis: speed > 1e-6 ? scaled(s.w, 1 / speed) : [0, 1, 0],
    speed: spinning ? speed : 0,
    turns: spinning ? TAU * turns : 0,
    from: quatToVector(s.q),
  };
}

export function turnPose(p: BallPose, q: Quat): void {
  'worklet';
  const v = quatToVector(q);
  const angle = length(v);
  if (angle < 1e-9) {
    p.turnX = 1;
    p.turnY = 0;
    p.turnZ = 0;
    p.turnAngle = 0;
    return;
  }
  p.turnX = v[0] / angle;
  p.turnY = v[1] / angle;
  p.turnZ = v[2] / angle;
  p.turnAngle = angle;
}

export function applySpin(s: SpinState, p: BallPose): void {
  'worklet';
  turnPose(p, s.q);
}
