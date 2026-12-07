// View space: x right, y up, z towards you; the ball is a unit sphere at the origin, seen
// orthographically. The print is centred on the ball frame's +z, upright along +y.

/** 9 numbers, row-major. */
export type Mat3 = number[];

/** Left-multiplies `out` in place by the row-major matrix r. */
function leftMultiply(
  out: Mat3,
  r00: number,
  r01: number,
  r02: number,
  r10: number,
  r11: number,
  r12: number,
  r20: number,
  r21: number,
  r22: number,
): void {
  'worklet';
  for (let j = 0; j < 3; j++) {
    const x = out[j];
    const y = out[3 + j];
    const z = out[6 + j];
    out[j] = r00 * x + r01 * y + r02 * z;
    out[3 + j] = r10 * x + r11 * y + r12 * z;
    out[6 + j] = r20 * x + r21 * y + r22 * z;
  }
}

/**
 * Writes M = T(axis, angle) · Rz(roll) · Rx(pitch) · Ry(yaw) · Rx(-restPitch) (ball → view).
 * +yaw moves the logo right, +pitch down, +roll counter-clockwise. With pitch = restPitch the logo
 * faces you at yaw 0 and yaw spins about an axis tipped towards you.
 */
export function ballRotation(
  out: Mat3,
  yaw: number,
  pitch: number,
  roll: number,
  restPitch: number,
  axisX: number,
  axisY: number,
  axisZ: number,
  angle: number,
): Mat3 {
  'worklet';
  // Ry(yaw) · Rx(-restPitch)
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cr = Math.cos(restPitch);
  const sr = Math.sin(restPitch);
  out[0] = cy;
  out[1] = -sy * sr;
  out[2] = sy * cr;
  out[3] = 0;
  out[4] = cr;
  out[5] = sr;
  out[6] = -sy;
  out[7] = -cy * sr;
  out[8] = cy * cr;
  // Rx(pitch)
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  leftMultiply(out, 1, 0, 0, 0, cp, -sp, 0, sp, cp);
  // Rz(roll)
  if (roll !== 0) {
    const cz = Math.cos(roll);
    const sz = Math.sin(roll);
    leftMultiply(out, cz, -sz, 0, sz, cz, 0, 0, 0, 1);
  }
  // T(axis, angle), Rodrigues
  const len = Math.sqrt(axisX * axisX + axisY * axisY + axisZ * axisZ);
  if (angle !== 0 && len > 1e-9) {
    const x = axisX / len;
    const y = axisY / len;
    const z = axisZ / len;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const t = 1 - c;
    leftMultiply(
      out,
      t * x * x + c,
      t * x * y - s * z,
      t * x * z + s * y,
      t * x * y + s * z,
      t * y * y + c,
      t * y * z - s * x,
      t * x * z - s * y,
      t * y * z + s * x,
      t * z * z + c,
    );
  }
  return out;
}

export type Vec3 = [number, number, number];

/** M · v: a point of the ball's frame in view space. */
export function ballToView(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

/** Mᵀ · v: a point in view space, in the ball's frame (M is a rotation, so Mᵀ is its inverse). */
export function viewToBall(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[3] * v[1] + m[6] * v[2],
    m[1] * v[0] + m[4] * v[1] + m[7] * v[2],
    m[2] * v[0] + m[5] * v[1] + m[8] * v[2],
  ];
}

/**
 * The visible point of the sphere under a screen point, both in ball radii from the ball's centre
 * (x right, y up). Null off the ball.
 */
export function sphereAt(x: number, y: number): Vec3 | null {
  const r2 = x * x + y * y;
  if (r2 > 1) return null;
  return [x, y, Math.sqrt(1 - r2)];
}

// A rotation built from many small turns (the finger's) is kept as a unit quaternion [w, x, y, z];
// a rotation vector is axis · angle, in view space.

export type Quat = [number, number, number, number];

export const QUAT_IDENTITY: Quat = [1, 0, 0, 0];

/** a · b: b first, then a. */
export function quatMultiply(a: Quat, b: Quat): Quat {
  'worklet';
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
}

export function quatNormalize(q: Quat): Quat {
  'worklet';
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

export function quatInverse(q: Quat): Quat {
  'worklet';
  return [q[0], -q[1], -q[2], -q[3]];
}

/** The rotation by a rotation vector. */
export function quatFromVector(v: Vec3): Quat {
  'worklet';
  const angle = Math.hypot(v[0], v[1], v[2]);
  if (angle < 1e-9) return [1, 0, 0, 0];
  const s = Math.sin(angle / 2) / angle;
  return [Math.cos(angle / 2), v[0] * s, v[1] * s, v[2] * s];
}

/** The shortest rotation vector of q (angle at most π). */
export function quatToVector(q: Quat): Vec3 {
  'worklet';
  const sign = q[0] < 0 ? -1 : 1;
  const s = Math.hypot(q[1], q[2], q[3]);
  if (s < 1e-9) return [0, 0, 0];
  const k = (sign * 2 * Math.atan2(s, sign * q[0])) / s;
  return [q[1] * k, q[2] * k, q[3] * k];
}

/** How far the print reaches on the sphere from its centre, in ball radii. */
export const PRINT_REACH = 0.62;

/** A visible sphere point's 0–1 print coordinates (u right, v down), or null; mirrors the shader. */
export function printAt(m: Mat3, viewPoint: Vec3, reach = PRINT_REACH): [number, number] | null {
  const p = viewToBall(m, viewPoint);
  if (p[2] <= 0) return null;
  const u = (p[0] / reach) * 0.5 + 0.5;
  const v = 1 - ((p[1] / reach) * 0.5 + 0.5);
  if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return null;
  return [u, v];
}

/** Where the centre of the mark is on screen, in ball radii, and whether it faces you. */
export function markCentre(m: Mat3): { x: number; y: number; facing: boolean } {
  const v = ballToView(m, [0, 0, 1]);
  return { x: v[0], y: v[1], facing: v[2] > 0 };
}
