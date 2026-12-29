import { restingPose } from '../ball/pose';
import { ballRotation, type Mat3 } from '../ball/sphere';
import { dragSpin, releaseSpin, spinVelocity } from '../ball/spin';
import { newTrack, printGate, stepTrack, type DialTrack } from './dial-motion';
import { DIAL_PITCH, poseSeat, printFacing } from './dial-pose';
import {
  grabDialSpin,
  isSpun,
  restingDialSpin,
  rollAway,
  spunTurn,
  stepDialSpin,
  strike,
  type DialSpin,
} from './dial-spin';

const FRAME = 1000 / 60;
const TRAVEL = 760;
const geometry = { cx: 195, cy: 626, radius: 380, size: 144 };

function turned(t: DialTrack, d: DialSpin): Mat3 {
  const p = restingPose(0, 0, 144, { restPitch: DIAL_PITCH });
  poseSeat(p, t, geometry, spunTurn(d, 0));
  return ballRotation(
    [],
    p.yaw,
    p.pitch,
    p.roll,
    p.restPitch,
    p.turnX,
    p.turnY,
    p.turnZ,
    p.turnAngle,
  );
}

function angleBetween(a: Mat3, b: Mat3): number {
  const trace = a.reduce((sum, v, i) => sum + v * b[i], 0);
  return Math.acos(Math.max(-1, Math.min(1, (trace - 1) / 2)));
}

function dragged(dx: number, dy: number) {
  const t = newTrack(0, 0);
  const d = restingDialSpin();
  let now = 1000;
  grabDialSpin(d, 0, now);
  for (let i = 0; i < 5; i++) {
    now += FRAME;
    dragSpin(d.spin, dx / 5, dy / 5, 72, now);
    stepDialSpin(d, now, FRAME / 1000);
  }
  return { t, d, now };
}

function flung(dx: number, dy: number) {
  const ball = dragged(dx, dy);
  releaseSpin(ball.d.spin, ball.now);
  ball.now += FRAME;
  stepDialSpin(ball.d, ball.now, FRAME / 1000);
  return ball;
}

function coasting() {
  const ball = flung(400, 0);
  for (let i = 0; i < 60; i++) {
    ball.now += FRAME;
    stepDialSpin(ball.d, ball.now, FRAME / 1000);
  }
  return ball;
}

describe('the pose of a spun ball', () => {
  it('is the dial’s own when the player’s part is nothing', () => {
    const t = { ...newTrack(20, 1.3), axisX: 0.4, axisY: 0.9, axisZ: 0.2, turn: 2.1 };
    const p = restingPose(0, 0, 144, { restPitch: DIAL_PITCH });
    const q = { ...p };
    poseSeat(p, t, geometry, null);
    poseSeat(q, t, geometry, [1, 0, 0, 0]);
    const at = (pose: typeof p) =>
      ballRotation(
        [],
        pose.yaw,
        pose.pitch,
        0,
        pose.restPitch,
        pose.turnX,
        pose.turnY,
        pose.turnZ,
        pose.turnAngle,
      );
    expect(angleBetween(at(p), at(q))).toBeCloseTo(0, 5);
    expect(q.x).toBe(p.x);
  });
});

describe('the game taking over a spun ball', () => {
  it.each([
    ['just let go', () => flung(90, 40)],
    ['flung at full speed', () => flung(400, 0)],
    ['a second into a full-speed coast', coasting],
    ['under the finger', () => dragged(90, 40)],
  ])('goes on from its turn and its speed, %s', (_, spun) => {
    const { t, d, now } = spun();
    const before = turned(t, d);
    const speed = Math.hypot(...spinVelocity(d.spin));
    expect(speed).toBeGreaterThan(3);
    rollAway(t, d, 0, -54, -5, 0, TRAVEL);
    expect(angleBetween(before, turned(t, d))).toBeCloseTo(0, 5);
    stepTrack(t, now + 2);
    stepDialSpin(d, now + 2, 0.002);
    expect(angleBetween(before, turned(t, d)) / 0.002 / speed).toBeCloseTo(1, 1);
  });

  it.each([FRAME, 50])('is only the dial’s as its roll lands (%d ms frames)', (frame) => {
    const { t, d, now } = flung(200, -60);
    rollAway(t, d, 0, -54, -5, 0, TRAVEL);
    let at = now;
    while (t.angle !== -54) {
      if (at - now < TRAVEL - 2 * frame) expect(isSpun(d, 0)).toBe(true);
      at += frame;
      stepTrack(t, at);
      stepDialSpin(d, at, frame / 1000);
    }
    expect(isSpun(d, 0)).toBe(false);
  });

  it('ignores the rest of the touch, and clicks no more', () => {
    const { t, d, now } = dragged(120, 0);
    strike(t, d, 0, 1, 0, 0, TRAVEL, 0.03);
    for (let at = now + FRAME; at < now + 2000; at += FRAME) {
      dragSpin(d.spin, 30, 0, 72, at);
      expect(stepDialSpin(d, at, FRAME / 1000)).toBeNull();
    }
    expect(isSpun(d, 0)).toBe(false);
  });

  it('strikes the ball along the way it spins', () => {
    const { t, d } = flung(-120, 0);
    strike(t, d, 0, 1, 0, 0, TRAVEL, 0.03);
    expect(t.axisY).toBeCloseTo(-1);
  });

  it.each([
    [150, 0],
    [-150, 0],
    [0, 150],
    [60, -200],
  ])('changes the number only round the back, and always does (fling %d, %d)', (dx, dy) => {
    const { t, d, now } = flung(dx, dy);
    t.pending = 1;
    strike(t, d, 0, 1, 0.3, 0.2, TRAVEL, 0.03);
    let at = now;
    while (t.pending > 0 && at < now + 2 * TRAVEL) {
      at += FRAME;
      stepTrack(t, at);
      stepDialSpin(d, at, FRAME / 1000);
      const p = restingPose(0, 0, 144, { restPitch: DIAL_PITCH });
      poseSeat(p, t, geometry, spunTurn(d, 0));
      const facing = printFacing(p, []);
      const gate = printGate(t, facing, true);
      if (gate === 'tumble') strike(t, d, 0, 1, 0, 0, TRAVEL, 0.03);
      if (gate !== 'next') continue;
      expect(facing).toBeLessThan(-0.5);
      t.pending = 0;
    }
    expect(t.pending).toBe(0);
  });
});
