import { SLOT_ANGLE } from '@/components/dial/dial-layout';

import {
  emptyDialMemory,
  planDial,
  type DialBallInput,
  type DialCommand,
  type DialInput,
  type DialMemory,
} from './dial-plan';

const timings = { landingRoll: 40, park: 820 };
const mod = (a: number) => ((a % 360) + 360) % 360;

interface BallState {
  initial: string;
  strokes?: Record<number, number>;
}

/**
 * A dial input: who is up and next, each ball's strokes; glyphs as roundView words them.
 * `onTee` false: the app waits for the up ball to be put on the tee.
 */
function input(
  phase: DialInput['phase'],
  hole: number,
  live: string | null,
  next: string | null,
  balls: Record<string, BallState>,
  onTee = true,
): DialInput {
  return {
    phase,
    hole,
    live,
    onTee,
    next,
    balls: Object.entries(balls).map(([ball, b], seat): DialBallInput => ({
      ball,
      seat,
      initial: b.initial,
      strokes: b.strokes ?? {},
      glyph:
        phase === 'wait'
          ? '0'
          : ball === live && onTee
            ? String(b.strokes?.[hole] ?? 0)
            : b.initial,
    })),
  };
}

const waiting = (hole: number, up: string, next: string | null, balls: Record<string, BallState>) =>
  input('live', hole, up, next, balls, false);

/** Runs the inputs in order; returns the last step's commands and the memory. */
function run(...inputs: DialInput[]): { commands: DialCommand[]; memory: DialMemory } {
  let memory = emptyDialMemory();
  let commands: DialCommand[] = [];
  for (const i of inputs) ({ memory, commands } = planDial(memory, i, timings));
  return { commands, memory };
}

const of = (commands: DialCommand[], kind: DialCommand['kind']) =>
  commands.filter((c) => c.kind === kind);

type Roll = Extract<DialCommand, { kind: 'roll' }>;
type Place = Extract<DialCommand, { kind: 'place' }>;
/** Seat → the angle it rolls to (mod 360). */
const rollsOf = (commands: DialCommand[]) =>
  Object.fromEntries((of(commands, 'roll') as Roll[]).map((r) => [r.seat, mod(r.to.angle)]));

const three = (strokes: Record<string, Record<number, number>> = {}) => ({
  a: { initial: 'A', strokes: strokes.a },
  b: { initial: 'B', strokes: strokes.b },
  c: { initial: 'C', strokes: strokes.c },
});

describe('planDial', () => {
  it('before the round: every ball out of sight, showing the logo', () => {
    const { commands } = run(input('wait', 1, null, null, three()));
    expect(of(commands, 'place')).toHaveLength(3);
    for (const c of of(commands, 'place')) {
      expect(c).toMatchObject({ spot: { angle: SLOT_ANGLE.under }, glyph: '0' });
    }
  });

  it('the round starting: the first ball is put at next up and rolls on 40 ms later', () => {
    const wait = input('wait', 1, null, null, three());
    const { commands } = run(wait, input('landing', 1, 'a', 'b', three()));
    const place = of(commands, 'place');
    expect(place).toEqual([
      { kind: 'place', seat: 0, spot: { angle: SLOT_ANGLE.next - 360, rest: -360 } },
    ]);
    const rolls = of(commands, 'roll') as Extract<DialCommand, { kind: 'roll' }>[];
    expect(rolls.map((r) => r.seat)).toEqual([0, 1]);
    expect(rolls.every((r) => r.delay === 40)).toBe(true);
    // The others now show their initials (out of sight, so at once).
    expect(of(commands, 'glyphs')).toEqual([
      { kind: 'glyphs', seat: 1, queue: ['B'] },
      { kind: 'glyphs', seat: 2, queue: ['C'] },
    ]);
  });

  it('a late join or relaunch: every ball in its slot at once, no landing', () => {
    const { commands } = run(input('live', 3, 'b', 'c', three({ b: { 3: 2 } })));
    expect(of(commands, 'roll')).toEqual([]);
    const place = of(commands, 'place') as Extract<DialCommand, { kind: 'place' }>[];
    expect(place.map((p) => [p.seat, mod(p.spot.angle), p.glyph])).toEqual([
      [0, mod(SLOT_ANGLE.under), 'A'],
      [1, 0, '2'],
      [2, SLOT_ANGLE.next, 'C'],
    ]);
  });

  it('a stroke: the live ball tumbles, and its count waits for the print to face away', () => {
    const start = input('live', 1, 'a', 'b', three({ a: { 1: 1 } }));
    const { commands } = run(start, input('live', 1, 'a', 'b', three({ a: { 1: 2 } })));
    expect(commands).toEqual([
      { kind: 'glyphs', seat: 0, queue: ['2'] },
      { kind: 'spin', seat: 0 },
    ]);
  });

  it('the turn passing: balls roll, the holed one swaps to its initial on the way', () => {
    const start = input('live', 1, 'a', 'b', three({ a: { 1: 2 } }));
    const pass = input('live', 1, 'b', 'c', three({ a: { 1: 2 } }));
    const { commands } = run(start, pass);
    expect((of(commands, 'roll') as { seat: number }[]).map((r) => r.seat).sort()).toEqual([
      0, 1, 2,
    ]);
    expect(of(commands, 'spin')).toEqual([]);
    expect(of(commands, 'glyphs')).toEqual([
      { kind: 'glyphs', seat: 0, queue: ['A'] },
      { kind: 'glyphs', seat: 1, queue: ['0'] },
    ]);
  });

  it('the cap in the same update as the pass: the ball tumbles to 9, then shows its initial', () => {
    const start = input('live', 1, 'a', 'b', three({ a: { 1: 8 } }));
    const capped = input('live', 1, 'b', 'c', three({ a: { 1: 9 } }));
    const { commands } = run(start, capped);
    expect(of(commands, 'spin')).toEqual([{ kind: 'spin', seat: 0 }]);
    expect(of(commands, 'glyphs')).toContainEqual({ kind: 'glyphs', seat: 0, queue: ['9', 'A'] });
    expect((of(commands, 'roll') as { seat: number }[]).map((r) => r.seat)).toContain(0);
  });

  it('a stroke and the cup in one update, the last ball on the hole: the count it ended on first', () => {
    const start = input('live', 1, 'c', 'a', three({ a: { 1: 2 }, b: { 1: 3 }, c: { 1: 1 } }));
    // C strokes and holes at once; it was the last on hole 1, so hole 2 starts with A.
    const both = input('live', 2, 'a', 'b', three({ a: { 1: 2 }, b: { 1: 3 }, c: { 1: 2 } }));
    const { commands } = run(start, both);
    expect(of(commands, 'spin')).toEqual([{ kind: 'spin', seat: 2 }]);
    expect(of(commands, 'glyphs')).toContainEqual({ kind: 'glyphs', seat: 2, queue: ['2', 'C'] });
  });

  it('the same ball live at the end of a hole and the start of the next: it tumbles to its new count', () => {
    const end = input('live', 1, 'a', null, three({ a: { 1: 3 } }));
    const next = input('live', 2, 'a', 'b', three({ a: { 1: 3 } }));
    const { commands } = run(end, next);
    expect(of(commands, 'roll')).toEqual([]);
    expect(commands).toContainEqual({ kind: 'glyphs', seat: 0, queue: ['0'] });
    expect(commands).toContainEqual({ kind: 'spin', seat: 0 });
  });

  it('two players: the ball that just played rolls off, then is parked at next up', () => {
    const two = { a: { initial: 'A' }, b: { initial: 'B' } };
    const { commands } = run(input('live', 1, 'a', 'b', two), input('live', 1, 'b', 'a', two));
    const park = of(commands, 'park') as Extract<DialCommand, { kind: 'park' }>[];
    expect(park).toHaveLength(1);
    expect(park[0]).toMatchObject({ seat: 0, after: 820 });
    expect(mod(park[0].spot.angle)).toBe(SLOT_ANGLE.next);
  });

  it('a changed count on the live ball at rest (a fix) tumbles it so the count can change', () => {
    const start = input('live', 1, 'a', 'b', three({ a: { 1: 4 } }));
    const fixed = input('live', 1, 'a', 'b', three({ a: { 1: 3 } }));
    const { commands } = run(start, fixed);
    expect(commands).toEqual([
      { kind: 'glyphs', seat: 0, queue: ['3'] },
      { kind: 'spin', seat: 0 },
    ]);
  });

  describe('a turn starts on the tee', () => {
    const start = input('live', 1, 'a', 'b', three({ a: { 1: 2 } }));
    const done = three({ a: { 1: 2 } });

    it('waiting: the ball that played rolls off, the up ball holds next up, the spot is empty', () => {
      const { commands, memory } = run(start, waiting(1, 'b', 'c', done));
      expect(rollsOf(commands)).toEqual({ 0: mod(SLOT_ANGLE.previous) });
      expect(memory.live).toBeNull();
      // The up ball keeps its initial until it is on the tee.
      expect(of(commands, 'glyphs')).toEqual([{ kind: 'glyphs', seat: 0, queue: ['A'] }]);
    });

    it('on the tee: the up ball rolls in from next up, the one after it round to next up', () => {
      const wait = waiting(1, 'b', 'c', done);
      const { commands } = run(start, wait, input('live', 1, 'b', 'c', done));
      expect(rollsOf(commands)).toEqual({ 1: 0, 2: SLOT_ANGLE.next });
      // The ball that played stays just past the left edge.
      expect(of(commands, 'glyphs')).toEqual([{ kind: 'glyphs', seat: 1, queue: ['0'] }]);
      expect((of(commands, 'roll') as Roll[]).every((r) => r.delay === 0)).toBe(true);
    });

    it('another ball put down while waiting: it rolls in; the named one stays next up', () => {
      const wait = waiting(1, 'b', 'c', done);
      const { commands } = run(start, wait, input('live', 1, 'c', 'b', done));
      expect(rollsOf(commands)).toEqual({ 2: 0 });
      expect(of(commands, 'place')).toEqual([]);
    });

    it('another ball while waiting, the named one later in the order: it goes out of sight', () => {
      const four = { ...done, d: { initial: 'D' } };
      const wait = waiting(1, 'b', 'c', four);
      const { commands } = run(
        input('live', 1, 'a', 'b', four),
        wait,
        input('live', 1, 'c', 'd', four),
      );
      expect(rollsOf(commands)).toEqual({ 2: 0, 3: SLOT_ANGLE.next });
      // Rolling down to under the screen would take B across the live spot.
      const place = of(commands, 'place') as Place[];
      expect(place.map((p) => [p.seat, mod(p.spot.angle)])).toEqual([[1, mod(SLOT_ANGLE.under)]]);
    });

    it('put down early: no waiting, the turn passes straight on as before', () => {
      const { commands } = run(start, input('live', 1, 'b', 'c', done));
      expect(rollsOf(commands)).toEqual({
        0: mod(SLOT_ANGLE.previous),
        1: 0,
        2: SLOT_ANGLE.next,
      });
    });

    it('a stroke while waiting (the tee missed it): the ball tumbles as it rolls in', () => {
      const wait = waiting(1, 'b', 'c', done);
      const struck = three({ a: { 1: 2 }, b: { 1: 1 } });
      const { commands } = run(start, wait, input('live', 1, 'b', 'c', struck));
      expect(rollsOf(commands)).toMatchObject({ 1: 0 });
      expect(commands).toContainEqual({ kind: 'spin', seat: 1 });
      expect(commands).toContainEqual({ kind: 'glyphs', seat: 1, queue: ['1'] });
    });

    it('a new hole: the last ball rolls off and the first of the next hole waits at next up', () => {
      const last = input('live', 1, 'c', null, three({ a: { 1: 2 }, b: { 1: 3 }, c: { 1: 1 } }));
      const scores = three({ a: { 1: 2 }, b: { 1: 3 }, c: { 1: 2 } });
      const { commands, memory } = run(last, waiting(2, 'a', 'b', scores));
      expect(rollsOf(commands)[2]).toBe(mod(SLOT_ANGLE.previous));
      expect(rollsOf(commands)[0]).toBe(SLOT_ANGLE.next);
      expect(memory.live).toBeNull();
      // C's last stroke came with the cup: it tumbles to 2 as it rolls off.
      expect(commands).toContainEqual({ kind: 'glyphs', seat: 2, queue: ['2', 'C'] });
    });

    it('the same ball last on a hole and first on the next: it rolls off, waits, rolls back in', () => {
      const end = input('live', 1, 'a', null, three({ a: { 1: 3 } }));
      const wait = waiting(2, 'a', 'b', three({ a: { 1: 3 } }));
      const off = run(end, wait);
      expect(rollsOf(off.commands)).toEqual({ 0: mod(SLOT_ANGLE.previous) });
      const park = of(off.commands, 'park') as Extract<DialCommand, { kind: 'park' }>[];
      expect(park.map((p) => [p.seat, mod(p.spot.angle)])).toEqual([[0, SLOT_ANGLE.next]]);
      const { commands } = run(end, wait, input('live', 2, 'a', 'b', three({ a: { 1: 3 } })));
      expect(rollsOf(commands)[0]).toBe(0);
    });

    it('the up ball changes while waiting (a fix finished it): the spot stays empty', () => {
      const wait = waiting(1, 'b', 'c', done);
      const { commands, memory } = run(start, wait, waiting(1, 'c', null, done));
      expect(Object.values(rollsOf(commands))).not.toContain(0);
      expect(rollsOf(commands)[2]).toBe(SLOT_ANGLE.next);
      expect(memory.live).toBeNull();
    });

    it('joined late while the app waits: every ball in its place, the spot empty', () => {
      const { commands } = run(waiting(3, 'b', 'c', three()));
      const place = of(commands, 'place') as Place[];
      expect(place.map((p) => [p.seat, mod(p.spot.angle), p.glyph])).toEqual([
        [0, mod(SLOT_ANGLE.under), 'A'],
        [1, SLOT_ANGLE.next, 'B'],
        [2, mod(SLOT_ANGLE.under), 'C'],
      ]);
    });

    it('a hole in one held over a waiting ball: it rolls in, and on release the next one waits', () => {
      const wait = waiting(1, 'b', 'c', done);
      const ace = three({ a: { 1: 2 }, b: { 1: 1 } });
      const held = input('live', 1, 'b', 'c', ace);
      const released = waiting(1, 'c', null, ace);
      const hold = run(start, wait, held);
      expect(rollsOf(hold.commands)[1]).toBe(0);
      const { commands, memory } = run(start, wait, held, released);
      expect(rollsOf(commands)[1]).toBe(mod(SLOT_ANGLE.previous));
      expect(Object.values(rollsOf(commands))).not.toContain(0);
      expect(memory.live).toBeNull();
    });
  });

  it('does nothing when nothing on the dial changed', () => {
    const state = input('live', 1, 'a', 'b', three({ a: { 1: 1 } }));
    expect(run(state, state).commands).toEqual([]);
  });
});
