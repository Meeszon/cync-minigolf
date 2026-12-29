import { dragSpin, glideSpinHome, grabSpin, releaseSpin, restingSpin, stepSpin } from './spin';
import { restingFeel, SPIN_FEEL, stepFeel } from './spin-feel';

const FRAME = 1 / 60;
const RADIUS = 68;

function ball(frame = FRAME) {
  const s = restingSpin();
  const f = restingFeel();
  const hits: { at: number; style: string }[] = [];
  let now = 0;
  const step = () => {
    stepSpin(s, frame);
    now += frame;
    const style = stepFeel(f, s, frame);
    if (style) hits.push({ at: now, style });
  };
  const run = (seconds: number) => {
    const end = now + seconds - frame / 2;
    while (now < end) step();
  };
  const grab = () => grabSpin(s, now * 1000);
  const drag = (speed: number, seconds: number) => {
    const end = now + seconds - frame / 2;
    while (now < end) {
      dragSpin(s, speed * RADIUS * frame, 0, RADIUS, now * 1000);
      step();
    }
  };
  const fling = (speed: number) => {
    grab();
    releaseSpin(s, now * 1000);
    s.w = [0, speed, 0];
  };
  return { s, hits, run, grab, drag, fling, let: () => releaseSpin(s, now * 1000) };
}

const gaps = (hits: { at: number }[]) => hits.slice(1).map((h, i) => h.at - hits[i].at);

function rolledAt(speed: number) {
  const b = ball();
  b.grab();
  b.drag(speed, 1);
  b.hits.length = 0;
  b.drag(speed, 2);
  return { rate: b.hits.length / 2, styles: [...new Set(b.hits.map((h) => h.style))] };
}

describe('the feel of the spinning ball', () => {
  it('clicks harder and more often the faster it rolls', () => {
    const [slow, middle, fast] = [1, 4, 12].map(rolledAt);
    expect(slow.styles).toEqual(['light']);
    expect(middle.styles).toEqual(['medium']);
    expect(fast.styles).toEqual(['heavy']);
    expect(middle.rate).toBeGreaterThan(slow.rate);
    expect(fast.rate).toBeGreaterThan(middle.rate);
  });

  it('clicks whichever way it rolls, also back and forth', () => {
    const b = ball();
    b.grab();
    for (let i = 0; i < 4; i++) b.drag(i % 2 ? -3 : 3, 0.3);
    expect(b.hits.length).toBeGreaterThan(4);
  });

  it.each([60, 120])('stays an even purr at full speed on a %i Hz screen', (hz) => {
    const b = ball(1 / hz);
    b.grab();
    b.drag(28, 0.5);
    b.hits.length = 0;
    b.drag(28, 1);
    const between = gaps(b.hits);
    expect(Math.min(...between)).toBeGreaterThanOrEqual(SPIN_FEEL.minGap);
    expect(Math.max(...between) - Math.min(...between)).toBeLessThan(0.001);
  });

  it('grows lighter and further apart as a fling coasts down', () => {
    const b = ball();
    b.fling(20);
    while (!b.s.settling) b.run(FRAME);
    const styles = b.hits.map((h) => h.style);
    expect(styles.filter((s, i) => s !== styles[i - 1])).toEqual(['heavy', 'medium', 'light']);
    const between = gaps(b.hits);
    between.slice(1).forEach((gap, i) => expect(gap).toBeGreaterThan(between[i] - FRAME * 1.5));
    expect(between[between.length - 1]).toBeGreaterThan(between[0] * 4);
  });

  it('does not flutter between two strengths at a border speed', () => {
    const b = ball();
    b.grab();
    b.drag(2.6, 1);
    b.hits.length = 0;
    for (let i = 0; i < 20; i++) b.drag(i % 2 ? 2.3 : 2.7, 0.1);
    expect(new Set(b.hits.map((h) => h.style))).toEqual(new Set(['medium']));
  });

  it('hits once as a finger catches a fast ball, clear of the last click', () => {
    const b = ball();
    b.fling(15);
    b.run(0.3);
    const before = b.hits.length;
    b.grab();
    b.run(1);
    expect(b.hits.slice(before).map((h) => h.style)).toEqual([SPIN_FEEL.catch.style]);
    expect(b.hits[before].at - b.hits[before - 1].at).toBeGreaterThanOrEqual(SPIN_FEEL.minGap);
  });

  it('is silent as a finger lands on a still ball or a slow one', () => {
    const b = ball();
    b.grab();
    b.run(0.5);
    expect(b.hits).toEqual([]);
    b.fling(1.5);
    b.run(0.1);
    b.hits.length = 0;
    b.grab();
    b.run(0.5);
    expect(b.hits).toEqual([]);
  });

  it('ends a spin with one solid hit, with quiet before it and nothing after', () => {
    const b = ball();
    b.fling(12);
    b.run(12);
    const last = b.hits[b.hits.length - 1];
    expect(last.style).toBe(SPIN_FEEL.rest.style);
    expect(last.at - b.hits[b.hits.length - 2].at).toBeGreaterThan(0.25);
  });

  it('comes back from a nudge without the hit', () => {
    const b = ball();
    b.grab();
    b.drag(2, 0.2);
    b.run(0.2);
    b.let();
    b.run(4);
    expect(b.hits.map((h) => h.style)).not.toContain(SPIN_FEEL.rest.style);
  });

  it('is silent while it is rolled home', () => {
    const b = ball();
    b.fling(15);
    b.run(0.3);
    b.hits.length = 0;
    glideSpinHome(b.s, 1);
    b.run(2);
    expect(b.hits).toEqual([]);
  });
});
