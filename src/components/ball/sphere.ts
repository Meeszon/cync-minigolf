// The ball's sphere maths, shared by the shader (as uniforms) and the tests.
//
// View space: x to the right, y up, z towards you. The ball is a unit sphere at the origin, seen
// face-on (orthographic). Its own frame holds the print: the mark is centred on the ball's +z, the
// right way up along its +y. At rest (every angle 0) the two frames line up: logo forward.
//
// The ball's turn is a matrix M from the ball's frame to view space:
//   M = T(axis, angle) · Rz(roll) · Rx(pitch) · Ry(yaw) · Rx(-restPitch)
// - yaw spins the ball about its vertical axis (positive: the logo moves right),
// - pitch tips it about the screen's x axis (positive: the logo moves down, the top comes to you),
// - roll turns it in the screen plane (positive: counter-clockwise),
// - restPitch is the pitch the ball is seen at when it rests logo forward: 0 face-on (Pick your
//   ball, Your name), 0.35 on the In round dial, seen a little from above. With pitch equal to
//   restPitch the two cancel at yaw 0 (logo straight at you), and yaw spins the ball about an
//   axis tipped towards you, like the walkthrough's dial balls. With pitch 0 instead, the logo
//   rests restPitch above the middle, turned up and away (the dial's bug until 2026-12-05).
// - T is one extra turn about any view-space axis: a putt's tumble, a roll in any direction, the
//   ball looking down into the hole. Any rotation is one axis and angle, so a trackball fits too.
//
// Matrices are 9 numbers, row-major.

export type Mat3 = number[];

export function identity(): Mat3 {
  return [1, 0, 0, 0, 1, 0, 0, 0, 1];
}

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
 * Writes the ball's turn M (ball frame to view space) into `out`, without allocating.
 * (axisX, axisY, axisZ) need not be normalised; a zero axis or angle means no extra turn.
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

/** How far the print reaches on the sphere from its centre, in ball radii (the walkthrough's 0.62). */
export const PRINT_REACH = 0.62;

/**
 * Where a visible sphere point lands on the print, as 0–1 coordinates of the print image
 * (u right, v down), or null when the point is not on the print. The shader does the same.
 */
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
