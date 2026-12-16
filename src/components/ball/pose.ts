export interface BallPose {
  x: number;
  y: number;
  size: number;
  lift: number;
  yaw: number;
  pitch: number;
  roll: number;
  restPitch: number;
  turnX: number;
  turnY: number;
  turnZ: number;
  turnAngle: number;
  flat: number;
  seatMark: number;
  opacity: number;
  shadow: number;
  sink: number;
  hole: number;
}

export function restingPose(
  x: number,
  y: number,
  size: number,
  overrides: Partial<BallPose> = {},
): BallPose {
  return {
    x,
    y,
    size,
    lift: 0,
    yaw: 0,
    pitch: overrides.restPitch ?? 0,
    roll: 0,
    restPitch: 0,
    turnX: 1,
    turnY: 0,
    turnZ: 0,
    turnAngle: 0,
    flat: 0,
    seatMark: 1,
    opacity: 1,
    shadow: 1,
    sink: 1,
    hole: 0,
    ...overrides,
  };
}

export function copyPose(from: BallPose, to: BallPose): BallPose {
  'worklet';
  to.x = from.x;
  to.y = from.y;
  to.size = from.size;
  to.lift = from.lift;
  to.yaw = from.yaw;
  to.pitch = from.pitch;
  to.roll = from.roll;
  to.restPitch = from.restPitch;
  to.turnX = from.turnX;
  to.turnY = from.turnY;
  to.turnZ = from.turnZ;
  to.turnAngle = from.turnAngle;
  to.flat = from.flat;
  to.seatMark = from.seatMark;
  to.opacity = from.opacity;
  to.shadow = from.shadow;
  to.sink = from.sink;
  to.hole = from.hole;
  return to;
}
