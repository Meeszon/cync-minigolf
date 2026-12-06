/**
 * Everything that places and turns a ball on screen. One object, so a motion writes it in place
 * every frame and the ball redraws once per frame, whatever changed.
 */
export interface BallPose {
  /** Centre of the ball at rest on the ground, in points. */
  x: number;
  y: number;
  /** Diameter in points. */
  size: number;
  /** How far the ball floats above its spot, in points. Its shadow shrinks and fades with it. */
  lift: number;
  /** The ball's turn, in radians. See sphere.ts. */
  yaw: number;
  pitch: number;
  roll: number;
  /**
   * The pitch it is seen at when it rests logo forward: 0 face-on, 0.35 on the In round dial. The
   * logo faces you only while `pitch` equals it (sphere.ts); `restingPose` sets both.
   */
  restPitch: number;
  /** One extra turn about a view-space axis: a putt's tumble, looking into the hole. */
  turnX: number;
  turnY: number;
  turnZ: number;
  turnAngle: number;
  /** 0 = the 3D ball, 1 = the flat seat ball it turns into. */
  flat: number;
  /**
   * The flat ball's mark against a Pick your ball seat's (46% of the ball): a player row's seat
   * ball prints it 21 across on 40, 1.14. It counts as far as the ball is flat.
   */
  seatMark: number;
  opacity: number;
  /** Opacity of the soft shadow on the ground under the ball. */
  shadow: number;
  /** Height of the ball's centre above the ground, in ball radii: 1 rests on it, less sinks. */
  sink: number;
  /** Radius of an open hole under the ball, in ball radii: 0 when there is none. */
  hole: number;
}

/**
 * A ball resting logo forward at (x, y). Its pitch is its rest pitch unless overridden: a ball
 * seen from above (restPitch) is tipped back by as much, so its print still faces you squarely.
 */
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

/** Copies every field of `from` into `to`, in place. */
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
