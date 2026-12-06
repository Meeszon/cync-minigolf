import { venueIds, venues } from '@/venue/venues';

import { dimpleCentres, dimpleRadius, buildDimpleMap, packUnit, texelDirection } from './dimples';
import {
  cubicBezier,
  easeGlide,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  smoothstep,
} from './easing';
import { applyMotion, HOLE_IN_ONE, motionDuration, NAME_PITCH, type BallMotion } from './motions';
import { copyPose, restingPose } from './pose';
import { PRINT_PIXELS, printLayout } from './print-layout';
import {
  ballRotation,
  ballToView,
  markCentre,
  printAt,
  sphereAt,
  viewToBall,
  type Mat3,
} from './sphere';

const TAU = 2 * Math.PI;
const rotation = (yaw = 0, pitch = 0, roll = 0, restPitch = 0, axis = [1, 0, 0], angle = 0) =>
  ballRotation(new Array(9), yaw, pitch, roll, restPitch, axis[0], axis[1], axis[2], angle);

function expectIdentity(m: Mat3) {
  [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, i) => expect(m[i]).toBeCloseTo(v, 6));
}

describe('easing', () => {
  it('cubic-bezier runs from 0 to 1 and matches the linear curve', () => {
    expect(cubicBezier(0.5, 0, 0.18, 1, 0)).toBe(0);
    expect(cubicBezier(0.5, 0, 0.18, 1, 1)).toBe(1);
    [0.1, 0.4, 0.8].forEach((x) =>
      expect(cubicBezier(0.25, 0.25, 0.75, 0.75, x)).toBeCloseTo(x, 4),
    );
  });

  it('cubic-bezier is monotonic for the ball curves', () => {
    let last = 0;
    for (let x = 0; x <= 1; x += 0.01) {
      const y = easeGlide(x);
      expect(y).toBeGreaterThanOrEqual(last - 1e-9);
      last = y;
    }
  });

  it('cubic-bezier matches the CSS ease-in-out at its midpoint', () => {
    // cubic-bezier(0.42, 0, 0.58, 1) is symmetric, so it passes through (0.5, 0.5).
    expect(cubicBezier(0.42, 0, 0.58, 1, 0.5)).toBeCloseTo(0.5, 4);
  });

  it('cubic ease-out, ease-in-out and smoothstep hit their ends and midpoints', () => {
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
    expect(smoothstep(0, 1, 0.5)).toBeCloseTo(0.5);
    expect(smoothstep(0.2, 0.4, 0)).toBe(0);
    expect(smoothstep(0.2, 0.4, 1)).toBe(1);
  });

  it('ease-out-back overshoots and settles at 1', () => {
    expect(easeOutBack(1, 0.7)).toBeCloseTo(1);
    const peak = Math.max(...Array.from({ length: 100 }, (_, i) => easeOutBack(i / 100, 0.7)));
    expect(peak).toBeGreaterThan(1);
  });
});

describe('sphere', () => {
  it('rests logo forward whatever the rest pitch', () => {
    expectIdentity(rotation());
    expectIdentity(rotation(0, 0.35, 0, 0.35));
    expectIdentity(rotation(TAU, 0, 0, 0, [0, 1, 0], TAU));
  });

  it('a resting pose seen from above still shows its print straight on', () => {
    const p = restingPose(0, 0, 100, { restPitch: 0.35 });
    expect(p.pitch).toBe(0.35);
    for (const yaw of [0, TAU, -2 * TAU]) {
      const m = rotation(yaw, p.pitch, p.roll, p.restPitch);
      const c = markCentre(m);
      expect(c.x).toBeCloseTo(0, 6);
      expect(c.y).toBeCloseTo(0, 6);
      // The print's up stays straight up: not turned away towards the top.
      const up = ballToView(m, [0, 1, 0]);
      expect(up[0]).toBeCloseTo(0, 6);
      expect(up[1]).toBeCloseTo(1, 6);
    }
    // Seen a little from above: as it rolls, the print rises towards the sides (a smile).
    expect(markCentre(rotation(Math.PI / 2, p.pitch, 0, p.restPitch)).y).toBeGreaterThan(0.3);
  });

  it('is a rotation: orthonormal, determinant 1', () => {
    const m = rotation(0.7, -0.3, 0.2, 0.35, [0.3, -1, 0.4], 1.1);
    const v = ballToView(m, [0.2, -0.5, 0.84]);
    expect(Math.hypot(...v)).toBeCloseTo(Math.hypot(0.2, -0.5, 0.84), 6);
    const back = viewToBall(m, v);
    expect(back[0]).toBeCloseTo(0.2, 6);
    expect(back[1]).toBeCloseTo(-0.5, 6);
    expect(back[2]).toBeCloseTo(0.84, 6);
    const det =
      m[0] * (m[4] * m[8] - m[5] * m[7]) -
      m[1] * (m[3] * m[8] - m[5] * m[6]) +
      m[2] * (m[3] * m[7] - m[4] * m[6]);
    expect(det).toBeCloseTo(1, 6);
  });

  it('moves the mark the way each angle says', () => {
    expect(markCentre(rotation(0.5)).x).toBeGreaterThan(0); // yaw: right
    expect(markCentre(rotation(0, 0.5)).y).toBeLessThan(0); // pitch: down
    expect(markCentre(rotation(0, 0, 0, 0, [1, 0, 0], 0.6)).y).toBeLessThan(0); // looks down
    // Roll turns the mark's up direction counter-clockwise.
    const up = ballToView(rotation(0, 0, 0.5), [0, 1, 0]);
    expect(up[0]).toBeLessThan(0);
  });

  it('hides the mark round the back after half a turn', () => {
    expect(markCentre(rotation(Math.PI)).facing).toBe(false);
    expect(markCentre(rotation(TAU)).facing).toBe(true);
  });

  it('turns the mark in the direction a tumble heads', () => {
    // heading 0 (right): the axis is (0, 1, tilt); the front travels right.
    const m = rotation(0, 0, 0, 0, [0, 1, 0], 0.4);
    expect(markCentre(m).x).toBeGreaterThan(0);
  });

  it('projects screen points onto the sphere', () => {
    expect(sphereAt(0, 0)).toEqual([0, 0, 1]);
    expect(sphereAt(1.01, 0)).toBeNull();
    const p = sphereAt(0.6, 0)!;
    expect(Math.hypot(...p)).toBeCloseTo(1);
  });

  it('maps the print onto the front, upright, and follows the ball as it turns', () => {
    expect(printAt(rotation(), [0, 0, 1])).toEqual([0.5, 0.5]);
    // Above the centre of the ball is the top half of the print (v < 0.5).
    expect(printAt(rotation(), sphereAt(0, 0.3)!)![1]).toBeLessThan(0.5);
    // Beyond the print's reach there is no print.
    expect(printAt(rotation(), sphereAt(0.7, 0)!)).toBeNull();
    // Turned right, the print's centre is seen to the right of the ball's centre.
    const m = rotation(0.3);
    const centre = ballToView(m, [0, 0, 1]);
    expect(printAt(m, centre)![0]).toBeCloseTo(0.5);
    expect(centre[0]).toBeGreaterThan(0);
    // Round the back, none of it shows.
    expect(printAt(rotation(Math.PI), [0, 0, 1])).toBeNull();
  });
});

describe('dimples', () => {
  const centres = dimpleCentres();

  it('has 362 unit-length dimples, about evenly spread', () => {
    expect(centres).toHaveLength(362);
    centres.forEach((c) => expect(Math.hypot(...c)).toBeCloseTo(1, 6));
    expect(dimpleRadius(362)).toBeGreaterThan(0.09);
    expect(dimpleRadius(362)).toBeLessThan(0.13);
  });

  it('maps each texel to its nearest and second nearest dimple', () => {
    const map = buildDimpleMap(64, 32);
    const decode = (i: number) => [0, 1, 2].map((c) => (map.pixels[i + c] / 255) * 2 - 1);
    for (let j = 0; j < map.height; j += 3) {
      for (let i = 0; i < map.width; i += 3) {
        const d = texelDirection(i, j, map.width, map.height);
        const ranked = centres
          .map((c) => c[0] * d[0] + c[1] * d[1] + c[2] * d[2])
          .map((dot, k) => ({ dot, k }))
          .sort((a, b) => b.dot - a.dot);
        const at = (j * 2 * map.width + i) * 4;
        const nearest = decode(at);
        const second = decode(at + map.width * 4);
        const want = centres[ranked[0].k];
        nearest.forEach((v, c) => expect(Math.abs(v - want[c])).toBeLessThan(0.01));
        if (ranked[1].dot - ranked[2].dot > 1e-6) {
          const want2 = centres[ranked[1].k];
          second.forEach((v, c) => expect(Math.abs(v - want2[c])).toBeLessThan(0.01));
        }
      }
    }
  });

  it('packs unit components into bytes the shader unpacks', () => {
    expect(packUnit(-1)).toBe(0);
    expect(packUnit(1)).toBe(255);
    expect((packUnit(0.3) / 255) * 2 - 1).toBeCloseTo(0.3, 2);
  });
});

describe('print layout', () => {
  it.each(venueIds)('fits the %s marks on the print', (id) => {
    const { mark, seatMark } = venues[id].brand.ball;
    for (const m of [mark, seatMark]) {
      const { scale } = printLayout(m);
      const longest = Math.max(m.box.width, m.box.height) * scale;
      expect(longest).toBeLessThanOrEqual(PRINT_PIXELS);
      expect(longest).toBeGreaterThan(PRINT_PIXELS / 2);
    }
  });

  it('puts the CYNC logo 430 px wide on the 512 px print, as the walkthrough does', () => {
    const { scale } = printLayout(venues.cync.brand.ball.mark);
    expect(915 * scale).toBeCloseTo(430, 0);
  });
});

describe('motions', () => {
  const run = (motion: BallMotion, t: number, start = restingPose(100, 200, 80)) => {
    const pose = copyPose(start, restingPose(0, 0, 0));
    const done = applyMotion(motion, t, start, pose);
    return { pose, done };
  };
  const wobble = { direction: 1, pitch: 0.2, roll: -0.15 };
  const hero = { x: 187.5, y: 232, size: 136 };

  it('rise and spin: the flat ball turns 3D and lands logo forward on its spot', () => {
    const start = restingPose(100, 500, 80, { flat: 1, shadow: 0 });
    expect(run({ type: 'riseAndSpin', to: hero, wobble }, 0.3, start).pose.flat).toBeCloseTo(0);
    const { pose, done } = run({ type: 'riseAndSpin', to: hero, wobble }, 1.42, start);
    expect(done).toBe(true);
    expect(pose).toMatchObject({ x: hero.x, y: hero.y, size: hero.size, shadow: 1 });
    expect(pose.yaw).toBeCloseTo(TAU);
    expect(pose.pitch).toBeCloseTo(NAME_PITCH);
    expect(pose.roll).toBeCloseTo(0);
  });

  it('rise back unwinds the turn and turns flat in its grid spot', () => {
    const start = restingPose(hero.x, hero.y, hero.size, { yaw: TAU + 0.1, pitch: NAME_PITCH });
    const to = { x: 100, y: 500, size: 80 };
    const { pose, done } = run({ type: 'riseBack', to, wobble }, RISE_BACK_END, start);
    expect(done).toBe(true);
    expect(pose).toMatchObject({ x: 100, y: 500, size: 80, flat: 1 });
    expect(Math.cos(pose.yaw)).toBeCloseTo(1);
  });

  it('to the seat: one whole roll, logo first, and flat', () => {
    const start = restingPose(hero.x, hero.y, hero.size, { yaw: 0.15, pitch: 0.08, lift: 3 });
    const seat = { x: 83, y: 357, size: 80 };
    expect(motionDuration({ type: 'toSeat', to: seat })).toBe(1);
    const { pose } = run({ type: 'toSeat', to: seat }, 1, start);
    expect(pose).toMatchObject({ x: 83, y: 357, size: 80, flat: 1, lift: 0, pitch: 0, roll: 0 });
    expect(pose.yaw).toBeCloseTo(-TAU);
  });

  it('from the seat: back out, 3D, at Your name pitch', () => {
    const start = restingPose(83, 357, 80, { flat: 1 });
    const { pose } = run({ type: 'fromSeat', to: hero }, 0.8, start);
    expect(pose.flat).toBeCloseTo(0);
    expect(pose.pitch).toBeCloseTo(NAME_PITCH);
    expect(pose.yaw).toBeCloseTo(TAU);
  });

  it('sway floats and sways about logo forward, and never ends', () => {
    for (let t = 0.5; t < 20; t += 0.37) {
      const { pose, done } = run({ type: 'sway' }, t);
      expect(done).toBe(false);
      expect(pose.lift).toBeGreaterThanOrEqual(0);
      expect(pose.lift).toBeLessThanOrEqual(6);
      expect(Math.abs(pose.yaw)).toBeLessThanOrEqual(0.2 + 1e-9);
      expect(markCentre(rotation(pose.yaw, pose.pitch, pose.roll)).facing).toBe(true);
    }
  });

  it('a putt tumbles whole turns and ends logo forward', () => {
    const putt: BallMotion = { type: 'spin', turns: 1, heading: 0.2, tilt: 0.1 };
    expect(motionDuration(putt)).toBeCloseTo(0.76);
    expect(motionDuration({ ...putt, turns: 2 })).toBeCloseTo(0.98);
    const mid = run(putt, 0.2).pose;
    expect(mid.turnAngle).toBeGreaterThan(0);
    const end = run(putt, 0.76);
    expect(end.done).toBe(true);
    expect(end.pose.turnAngle).toBe(0);
    expect(end.pose.x).toBeCloseTo(100);
  });

  it('a putt mid-tumble carries on about the same axis to a whole turn', () => {
    const start = restingPose(100, 200, 80, { turnX: 0, turnY: 1, turnZ: 0, turnAngle: 2 });
    const putt: BallMotion = { type: 'spin', turns: 1, heading: 2, tilt: 0 };
    const early = run(putt, 0.001, start).pose;
    expect(early.turnAngle).toBeCloseTo(2, 1);
    expect(early.turnY).toBe(1);
    expect(run(putt, 0.75, start).pose.turnAngle).toBeCloseTo(TAU, 1);
  });

  it('a roll turns as far as it travels', () => {
    const { pose } = run({ type: 'roll', distance: 60 }, 0.76);
    expect(pose.x).toBeCloseTo(160);
    expect(pose.yaw).toBeCloseTo(60 / 40);
  });

  it('hole in one: the hole opens, the ball looks down then up, drops, and the hole shuts', () => {
    const m: BallMotion = { type: 'holeInOne' };
    const at = (t: number) => run(m, t).pose;
    expect(at(0).hole).toBe(0);
    expect(at(0.3).hole).toBeCloseTo(HOLE_IN_ONE.radius, 1);
    expect(at(0.5).turnAngle).toBeGreaterThan(0.3); // looking down into it
    expect(at(0.95).turnAngle).toBeLessThan(0); // back up at you
    expect(at(1).sink).toBe(1); // still hanging on the lip
    expect(at(1.2).sink).toBeLessThan(1); // dropping
    expect(at(1.32).opacity).toBe(0); // gone
    const end = run(m, motionDuration(m));
    expect(end.done).toBe(true);
    expect(end.pose).toMatchObject({ hole: 0, sink: 1, opacity: 0 });
  });
});

const RISE_BACK_END = 0.9;
