import {
  SLOT_ANGLE,
  dialSlots,
  landingStart,
  planTurn,
  spotFor,
  type DialSpot,
} from '@/components/dial/dial-layout';
import type { BallId } from '@/domain';

import type { RoundPhaseName } from '../use-round-phase';

export interface DialBallInput {
  ball: BallId;
  seat: number;
  glyph: string;
  strokes: Readonly<Record<number, number>>;
}

export interface DialInput {
  phase: RoundPhaseName;
  hole: number;
  live: BallId | null;
  onTee: boolean;
  next: BallId | null;
  balls: readonly DialBallInput[];
}

export interface DialMemory {
  started: boolean;
  landed: boolean;
  spots: Map<BallId, DialSpot>;
  live: BallId | null;
  previous: BallId | null;
  up: BallId | null;
  hole: number;
  liveStrokes: number;
  glyphs: Map<BallId, string>;
}

export type DialCommand =
  | { kind: 'place'; seat: number; spot: DialSpot; glyph?: string }
  | { kind: 'roll'; seat: number; to: DialSpot; fromRest: number; delay: number }
  | { kind: 'spin'; seat: number }
  | { kind: 'park'; seat: number; spot: DialSpot; after: number }
  | { kind: 'glyphs'; seat: number; queue: string[] };

interface DialTimings {
  landingRoll: number;
  park: number;
}

export function emptyDialMemory(): DialMemory {
  return {
    started: false,
    landed: false,
    spots: new Map(),
    live: null,
    previous: null,
    up: null,
    hole: 0,
    liveStrokes: 0,
    glyphs: new Map(),
  };
}

const strokesOn = (b: DialBallInput | undefined, hole: number) => b?.strokes[hole] ?? 0;

const sameSpot = (a: DialSpot, b: DialSpot) => a.angle === b.angle && a.rest === b.rest;
const atNext = (spot: DialSpot) => (((spot.angle - SLOT_ANGLE.next) % 360) + 360) % 360 === 0;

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
  const inSpot = input.onTee ? input.live : null;
  const leaving = memory.live !== null && memory.live !== inSpot;
  const previous = leaving ? memory.live : memory.previous;
  const turn = {
    balls: ids,
    live: inSpot,
    next: input.onTee ? input.next : input.live,
    previous,
  };
  const next: DialMemory = {
    ...memory,
    spots,
    glyphs,
    live: inSpot,
    previous,
    up: input.live,
    hole: input.hole,
    liveStrokes: inSpot ? strokesOn(byId.get(inSpot), input.hole) : 0,
  };

  if (!memory.started) {
    next.started = true;
    next.previous = null;
    const slots = input.phase === 'wait' ? null : dialSlots({ ...turn, previous: null });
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
  const before = new Map<BallId, string[]>();

  if (!memory.landed) {
    next.landed = true;
    next.previous = null;
    const moves = planTurn(spots, { ...turn, previous: null });
    for (const move of moves) {
      const first = move.ball === inSpot;
      const from = first ? landingStart(move) : move.from;
      if (first) commands.push({ kind: 'place', seat: seatOf(move.ball), spot: from });
      spots.set(move.ball, move.to);
      if (sameSpot(from, move.to)) continue;
      rolling.add(move.ball);
      commands.push({
        kind: 'roll',
        seat: seatOf(move.ball),
        to: move.to,
        fromRest: from.rest,
        delay: timings.landingRoll,
      });
    }
  } else if (inSpot !== memory.live || input.live !== memory.up) {
    const moves = planTurn(spots, turn);
    for (const move of moves) {
      spots.set(move.ball, move.park ?? move.to);
      const moved = !sameSpot(move.from, move.to);
      const dropsBack =
        move.ball !== inSpot && atNext(move.from) && move.to.angle < move.from.angle;
      if (moved && dropsBack) {
        commands.push({ kind: 'place', seat: seatOf(move.ball), spot: move.to });
      } else if (moved) {
        rolling.add(move.ball);
        commands.push({
          kind: 'roll',
          seat: seatOf(move.ball),
          to: move.to,
          fromRest: move.from.rest,
          delay: 0,
        });
      }
      if (move.park && !sameSpot(move.to, move.park)) {
        commands.push({
          kind: 'park',
          seat: seatOf(move.ball),
          spot: move.park,
          after: timings.park,
        });
      }
    }
    if (leaving && memory.live && byId.has(memory.live)) {
      const final = strokesOn(byId.get(memory.live), memory.hole);
      if (final > memory.liveStrokes) {
        spinning.add(memory.live);
        before.set(memory.live, [String(final)]);
      }
    }
    if (inSpot && next.liveStrokes > 0) spinning.add(inSpot);
  } else if (inSpot) {
    const newHole = input.hole !== memory.hole;
    if (newHole || next.liveStrokes > memory.liveStrokes) spinning.add(inSpot);
  }

  for (const b of input.balls) {
    if (glyphs.get(b.ball) === b.glyph && !before.has(b.ball)) continue;
    glyphs.set(b.ball, b.glyph);
    if (b.ball === inSpot && !rolling.has(b.ball)) spinning.add(b.ball);
    commands.push({
      kind: 'glyphs',
      seat: b.seat,
      queue: [...(before.get(b.ball) ?? []), b.glyph],
    });
  }
  for (const ball of spinning) commands.push({ kind: 'spin', seat: seatOf(ball) });

  return { memory: next, commands };
}
