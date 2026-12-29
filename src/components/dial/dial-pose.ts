import type { BallPose } from '../ball';
import { ballRotation, quatFromVector, quatMultiply, type Mat3, type Quat } from '../ball/sphere';
import { turnPose } from '../ball/spin';
import { dialPoint } from './dial-layout';
import type { DialTrack } from './dial-motion';
import type { DialGeometry } from './dial-seat';

export const DIAL_PITCH = 0.35;

const ROLL_Y = Math.cos(DIAL_PITCH);
const ROLL_Z = Math.sin(DIAL_PITCH);

export function movesBalls(a: DialGeometry, b: DialGeometry): boolean {
  'worklet';
  return a.cx !== b.cx || a.cy !== b.cy || a.radius !== b.radius || a.size !== b.size;
}

export function poseSeat(p: BallPose, t: DialTrack, g: DialGeometry, spun: Quat | null): void {
  'worklet';
  const at = dialPoint(g.cx, g.cy, g.radius, t.angle);
  const push = t.nudge * g.size;
  p.x = at.x + push * Math.cos(t.heading);
  p.y = at.y - push * Math.sin(t.heading);
  p.size = g.size;
  if (!spun) {
    p.yaw = t.yaw;
    p.turnX = t.axisX;
    p.turnY = t.axisY;
    p.turnZ = t.axisZ;
    p.turnAngle = t.turn;
    return;
  }
  // The dial's own turns go on top of the player's, so they keep their direction on screen.
  const k = t.turn / Math.hypot(t.axisX, t.axisY, t.axisZ);
  const tumble = quatFromVector([t.axisX * k, t.axisY * k, t.axisZ * k]);
  const roll = quatFromVector([0, ROLL_Y * t.yaw, ROLL_Z * t.yaw]);
  p.yaw = 0;
  turnPose(p, quatMultiply(tumble, quatMultiply(roll, spun)));
}

export function printFacing(p: BallPose, scratch: Mat3): number {
  'worklet';
  const { yaw, pitch, roll, restPitch, turnX, turnY, turnZ, turnAngle } = p;
  return ballRotation(scratch, yaw, pitch, roll, restPitch, turnX, turnY, turnZ, turnAngle)[8];
}
