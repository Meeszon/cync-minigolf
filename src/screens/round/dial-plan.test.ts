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

/** A dial input: who is live and next, each ball's strokes; glyphs as roundView words them. */
function input(
  phase: DialInput['phase'],
  hole: number,
  live: string | null,
  next: string | null,
  balls: Record<string, BallState>,
): DialInput {
  return {
    phase,
    hole,
    live,
    next,
    balls: Object.entries(balls).map(([ball, b], seat): DialBallInput => ({
      ball,
      seat,
      initial: b.initial,
      strokes: b.strokes ?? {},
      glyph: phase === 'wait' ? '0' : ball === live ? String(b.strokes?.[hole] ?? 0) : b.initial,
    })),
  };
}

/** Runs the inputs in order; returns the last step's commands and the memory. */
function run(...inputs: DialInput[]): { commands: DialCommand[]; memory: DialMemory } {
  let memory = emptyDialMemory();
  let commands: DialCommand[] = [];
  for (const i of inputs) ({ memory, commands } = planDial(memory, i, timings));
  return { commands, memory };
}

const of = (commands: DialCommand[], kind: DialCommand['kind']) =>
  commands.filter((c) => c.kind === kind);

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

  it('does nothing when nothing on the dial changed', () => {
    const state = input('live', 1, 'a', 'b', three({ a: { 1: 1 } }));
    expect(run(state, state).commands).toEqual([]);
  });
});
