// What the In round dial does for each new game state, as a pure step: from what it remembers and
// the new state, the commands for the dial (place, roll, tumble, park, new prints). The hook
// (use-round-dial.ts) runs them; the dial itself (BallDial) only shows a new print while the old
// one faces away, so a count or initial never changes in view.

import {
  dialSlots,
  landingStart,
  planTurn,
  spotFor,
  type DialSpot,
} from '@/components/dial/dial-layout';
import type { BallId } from '@/domain';

export type DialPhase = 'wait' | 'landing' | 'live';

export interface DialBallInput {
  ball: BallId;
  seat: number;
  /** What it shows now: its count while live ("0": the logo), else the initial. */
  glyph: string;
  /** The player's initial (what it shows when it is not live). */
  initial: string;
  /** Its strokes per hole number. */
  strokes: Readonly<Record<number, number>>;
}

export interface DialInput {
  phase: DialPhase;
  /** The hole being played. */
  hole: number;
  live: BallId | null;
  next: BallId | null;
  balls: readonly DialBallInput[];
}

export interface DialMemory {
  /** Placed for the first time. */
  started: boolean;
  /** The first ball has landed (or the screen came in with the round on). */
  landed: boolean;
  spots: Map<BallId, DialSpot>;
  live: BallId | null;
  hole: number;
  /** The live ball's strokes on `hole`. */
  liveStrokes: number;
  /** The last glyph asked of each ball. */
  glyphs: Map<BallId, string>;
}

export type DialCommand =
  /** At once, out of sight; with a glyph, that shows at once too. */
  | { kind: 'place'; seat: number; spot: DialSpot; glyph?: string }
  /** Rolls from where it is (`fromRest`: its live spot until now), after `delay` ms. */
  | { kind: 'roll'; seat: number; to: DialSpot; fromRest: number; delay: number }
  /** A putt: the ball tumbles. */
  | { kind: 'spin'; seat: number }
  /** Parked at next up after `after` ms, unless something newer happens to it first. */
  | { kind: 'park'; seat: number; spot: DialSpot; after: number }
  /** The prints to show, in turn, each the next time the print faces away (or it is out of sight). */
  | { kind: 'glyphs'; seat: number; queue: string[] };

export interface DialTimings {
  /** The landing's roll starts this long after the ball is placed (the walkthrough's pre → land). */
  landingRoll: number;
  /** Two players: the ball that just played is parked after this long. */
  park: number;
}

export function emptyDialMemory(): DialMemory {
  return {
    started: false,
    landed: false,
    spots: new Map(),
    live: null,
    hole: 0,
    liveStrokes: 0,
    glyphs: new Map(),
  };
}

const strokesOn = (b: DialBallInput | undefined, hole: number) => b?.strokes[hole] ?? 0;

/** One step of the dial: the new memory and what to do. */
export function planDial(
  memory: DialMemory,
  input: DialInput,
  timings: DialTimings,
): { memory: DialMemory; commands: DialCommand[] } {
  const commands: DialCommand[] = [];
  const ids = input.balls.map((b) => b.ball);
  const byId = new Map(input.balls.map((b) => [b.ball, b]));
  const seatOf = (ball: BallId) => byId.get(ball)!.seat;
  const spots = new Map(memory.spots);
  const glyphs = new Map(memory.glyphs);
  const next: DialMemory = {
    ...memory,
    spots,
    glyphs,
    live: input.live,
    hole: input.hole,
    liveStrokes: input.live ? strokesOn(byId.get(input.live), input.hole) : 0,
  };

  // First time: every ball where it is, showing what it shows, without motion.
  if (!memory.started) {
    next.started = true;
    const slots =
      input.phase === 'wait'
        ? null
        : dialSlots({ balls: ids, live: input.live, next: input.next, previous: null });
    next.landed = input.phase !== 'wait';
    for (const b of input.balls) {
      const spot = spotFor(slots?.get(b.ball) ?? 'under');
      spots.set(b.ball, spot);
      glyphs.set(b.ball, b.glyph);
      commands.push({ kind: 'place', seat: b.seat, spot, glyph: b.glyph });
    }
    return { memory: next, commands };
  }

  if (input.phase === 'wait') return { memory: next, commands };

  const rolling = new Set<BallId>();
  const spinning = new Set<BallId>();
  /** Prints to queue before the ball's own new glyph. */
  const before = new Map<BallId, string[]>();

  if (!memory.landed) {
    // The round starts (teeGo): the first ball is put at next up, then rolls onto the tee.
    next.landed = true;
    const moves = planTurn(spots, {
      balls: ids,
      live: input.live,
      next: input.next,
      previous: null,
    });
    for (const move of moves) {
      const first = move.ball === input.live;
      const from = first ? landingStart(move) : move.from;
      if (first) commands.push({ kind: 'place', seat: seatOf(move.ball), spot: from });
      spots.set(move.ball, move.to);
      if (from.angle === move.to.angle && from.rest === move.to.rest) continue;
      rolling.add(move.ball);
      commands.push({
        kind: 'roll',
        seat: seatOf(move.ball),
        to: move.to,
        fromRest: from.rest,
        delay: timings.landingRoll,
      });
    }
  } else if (input.live !== memory.live) {
    // The turn passes: every ball rolls one place round.
    const previous = memory.live;
    const moves = planTurn(spots, { balls: ids, live: input.live, next: input.next, previous });
    for (const move of moves) {
      spots.set(move.ball, move.park ?? move.to);
      if (move.from.angle === move.to.angle && move.from.rest === move.to.rest) continue;
      rolling.add(move.ball);
      commands.push({
        kind: 'roll',
        seat: seatOf(move.ball),
        to: move.to,
        fromRest: move.from.rest,
        delay: 0,
      });
      if (move.park) {
        commands.push({
          kind: 'park',
          seat: seatOf(move.ball),
          spot: move.park,
          after: timings.park,
        });
      }
    }
    // Its last stroke came with the pass (the cap, or a stroke and the cup at once): it tumbles
    // to its final count as it rolls off, then shows its initial.
    if (previous && byId.has(previous)) {
      const final = strokesOn(byId.get(previous), memory.hole);
      if (final > memory.liveStrokes) {
        spinning.add(previous);
        before.set(previous, [String(final)]);
      }
    }
    // Taken out of turn with a stroke: it tumbles as it rolls in.
    if (input.live && next.liveStrokes > 0) spinning.add(input.live);
  } else if (input.live) {
    // The same ball plays on: a putt, or a new hole for it (its count starts again).
    const newHole = input.hole !== memory.hole;
    if (newHole || next.liveStrokes > memory.liveStrokes) spinning.add(input.live);
  }

  // New prints. On a ball that moves, each shows when its print is round the back. The live ball
  // at rest whose print changes anyway (a fixed score) tumbles so that it can change.
  for (const b of input.balls) {
    if (glyphs.get(b.ball) === b.glyph && !before.has(b.ball)) continue;
    glyphs.set(b.ball, b.glyph);
    if (b.ball === input.live && !rolling.has(b.ball)) spinning.add(b.ball);
    commands.push({
      kind: 'glyphs',
      seat: b.seat,
      queue: [...(before.get(b.ball) ?? []), b.glyph],
    });
  }
  for (const ball of spinning) commands.push({ kind: 'spin', seat: seatOf(ball) });

  return { memory: next, commands };
}
