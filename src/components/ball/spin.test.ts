import { restingPose } from './pose';
import { ballRotation, markCentre, quatFromVector, quatToVector, type Mat3 } from './sphere';
import {
  applySpin,
  dragSpin,
  glideSpinHome,
  grabSpin,
  isSpinAtRest,
  releaseSpin,
  restingSpin,
  SPIN,
  spinTurns,
  stepSpin,
  type SpinState,
} from './spin';

const FRAME = 1 / 60;

function run(s: SpinState, seconds: number) {
  for (let t = 0; t < seconds; t += FRAME) stepSpin(s, FRAME);
}

/** Where the logo's centre shows, in ball radii. */
function mark(s: SpinState) {
  const p = restingPose(0, 0, 100);
  applySpin(s, p);
  const m: Mat3 = [];
  ballRotation(m, 0, 0, 0, 0, p.turnX, p.turnY, p.turnZ, p.turnAngle);
  return markCentre(m);
}

/** A drag of dx, dy points in moves of one frame each, over a ball of radius 50. */
function drag(s: SpinState, dx: number, dy: number, moves: number, start = 0) {
  grabSpin(s, start);
  for (let i = 1; i <= moves; i++) {
    dragSpin(s, dx / moves, dy / moves, 50, start + i * 16);
    stepSpin(s, FRAME);
  }
  return start + moves * 16;
}

describe('rotation vectors', () => {
  it('round-trip through a quaternion', () => {
    const v = quatToVector(quatFromVector([0.3, -1.2, 0.5]));
    expect(v[0]).toBeCloseTo(0.3);
    expect(v[1]).toBeCloseTo(-1.2);
    expect(v[2]).toBeCloseTo(0.5);
  });

  it('come back as the shortest way round', () => {
    const v = quatToVector(quatFromVector([0, 1.5 * Math.PI, 0]));
    expect(v[1]).toBeCloseTo(-0.5 * Math.PI);
  });
});

describe('spinning the ball', () => {
  it('starts at rest, logo forward', () => {
    const s = restingSpin();
    expect(isSpinAtRest(s)).toBe(true);
    expect(mark(s)).toMatchObject({ x: 0, y: 0, facing: true });
  });

  it('rolls the spot under the finger with it', () => {
    const s = restingSpin();
    drag(s, 20, 0, 4);
    run(s, 0.3);
    // Dragged right, the logo has moved right.
    expect(mark(s).x).toBeGreaterThan(0.2);
  });

  it('rolls down when dragged down', () => {
    const s = restingSpin();
    grabSpin(s, 0);
    dragSpin(s, 0, 20, 50, 16);
    run(s, 0.3);
    expect(mark(s).y).toBeLessThan(-0.2);
  });

  it('trails the finger a little', () => {
    const s = restingSpin();
    grabSpin(s, 0);
    dragSpin(s, 30, 0, 50, 16);
    stepSpin(s, FRAME);
    const one = mark(s).x;
    run(s, 0.5);
    expect(one).toBeGreaterThan(0);
    expect(mark(s).x).toBeGreaterThan(one);
  });

  it('coasts after a fling, then settles logo forward', () => {
    const s = restingSpin();
    const end = drag(s, 120, 0, 4);
    releaseSpin(s, end);
    expect(s.w[1]).toBeGreaterThan(SPIN.settleSpeed);
    stepSpin(s, FRAME);
    expect(isSpinAtRest(s)).toBe(false);
    run(s, 12);
    expect(isSpinAtRest(s)).toBe(true);
  });

  it('caps how fast it spins', () => {
    const s = restingSpin();
    grabSpin(s, 0);
    for (let i = 1; i < 10; i++) dragSpin(s, 400, 0, 50, i * 8);
    expect(s.w[1]).toBeLessThanOrEqual(SPIN.maxSpeed);
  });

  it('is not flung when held still before letting go', () => {
    const s = restingSpin();
    const end = drag(s, 60, 0, 3);
    releaseSpin(s, end + SPIN.holdMs + 1);
    expect(s.w).toEqual([0, 0, 0]);
    run(s, 4);
    expect(isSpinAtRest(s)).toBe(true);
  });

  it('is caught by a finger while coasting', () => {
    const s = restingSpin();
    releaseSpin(s, drag(s, 120, 0, 4));
    run(s, 0.2);
    grabSpin(s, 1000);
    expect(s.w).toEqual([0, 0, 0]);
    const held = mark(s).x;
    run(s, 0.2);
    expect(mark(s).x).toBeCloseTo(held);
  });

  it('glides home in exactly the time given, even mid-fling', () => {
    const s = restingSpin();
    releaseSpin(s, drag(s, 120, 40, 4));
    run(s, 0.1);
    glideSpinHome(s, 1);
    expect(isSpinAtRest(s)).toBe(false);
    run(s, 0.98);
    expect(isSpinAtRest(s)).toBe(false);
    run(s, 0.05);
    expect(isSpinAtRest(s)).toBe(true);
    expect(mark(s)).toMatchObject({ x: 0, y: 0, facing: true });
  });

  it('ignores the finger while gliding home', () => {
    const s = restingSpin();
    releaseSpin(s, drag(s, 60, 0, 4));
    glideSpinHome(s, 0.5);
    grabSpin(s, 2000);
    expect(s.dragging).toBe(false);
  });

  it('counts the whole turns the finger rolls it, but not the glide home', () => {
    const s = restingSpin();
    const end = drag(s, 2 * Math.PI * 50 * 1.5, 0, 90);
    run(s, 0.5);
    expect(spinTurns(s)).toBe(1);
    releaseSpin(s, end + 1000);
    glideSpinHome(s, 0.5);
    run(s, 0.4);
    expect(spinTurns(s)).toBe(1);
  });
});
