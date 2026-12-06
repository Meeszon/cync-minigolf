// The In round dial (the walkthrough's dialSpot): a big circle whose centre sits far below the
// screen. Straight down from above, the live ball sits on it at twelve o'clock; the next one
// waits just past the right edge, the one that just played just past the left edge, the rest
// under the screen. Only the live ball is ever on screen.
//
// Angles are in degrees, clockwise from twelve o'clock (CSS rotate). They only ever count down:
// a ball always rolls the same way round (up the right, over the top, down the left) and never
// back across the screen, whatever the turn does. The walkthrough counts laps for that; here
// each ball keeps its own angle and goes down to the next angle that puts it in its slot, which
// is the same for a normal turn and still works when the sensor takes a ball out of turn.
//
// `rest` is the angle where the ball is, was or will be in the live spot: there its print reads
// upright. A ball's turn (yaw) is `rollPerDegree × (angle − rest)`, so it rolls as far as it
// travels and faces you exactly at twelve o'clock.

import type { BallId } from '@/domain';

export type DialSlot = 'live' | 'next' | 'previous' | 'under';

/** Where each slot is on the dial (the walkthrough's 0, 54, −54 and −180). */
export const SLOT_ANGLE: Readonly<Record<DialSlot, number>> = {
  live: 0,
  next: 54,
  previous: -54,
  under: -180,
};

/** A ball's place on the dial. */
export interface DialSpot {
  angle: number;
  rest: number;
}

/** One ball's move when the turn changes. */
export interface DialMove {
  ball: BallId;
  from: DialSpot;
  to: DialSpot;
  /**
   * Two players (or a ball taken out of turn): the ball that just played is also next up. It rolls
   * off to the left like the others, then is parked here, without motion and out of sight.
   */
  park: DialSpot | null;
}

/** The angle `slot` is at, at or below `from`: a ball in its slot stays where it is. */
export function slotAngle(from: number, slot: DialSlot): number {
  const at = SLOT_ANGLE[slot];
  return at + 360 * Math.floor((from - at) / 360);
}

/** Where the live spot is for a ball at `angle` in `slot` (see `rest` above). */
export function restFor(slot: DialSlot, angle: number): number {
  switch (slot) {
    case 'live':
      return angle;
    case 'next':
      return angle - SLOT_ANGLE.next;
    case 'previous':
      return angle - SLOT_ANGLE.previous;
    case 'under':
      return angle;
  }
}

/** A ball in `slot`, on a fresh dial. */
export function spotFor(slot: DialSlot): DialSpot {
  const angle = SLOT_ANGLE[slot];
  return { angle, rest: restFor(slot, angle) };
}

export interface DialTurn {
  /** Every ball on the dial. */
  balls: readonly BallId[];
  live: BallId | null;
  next: BallId | null;
  /** The ball that was live before this one. */
  previous: BallId | null;
}

/** Which slot each ball is in. */
export function dialSlots({ balls, live, next, previous }: DialTurn): Map<BallId, DialSlot> {
  const slots = new Map<BallId, DialSlot>();
  for (const ball of balls) {
    if (ball === live) slots.set(ball, 'live');
    else if (ball === previous) slots.set(ball, 'previous');
    else if (ball === next) slots.set(ball, 'next');
    else slots.set(ball, 'under');
  }
  return slots;
}

/**
 * How every ball moves for a new turn, from where they are now. Balls already in their slot stay
 * (from and to are the same).
 */
export function planTurn(spots: ReadonlyMap<BallId, DialSpot>, turn: DialTurn): DialMove[] {
  const slots = dialSlots(turn);
  return turn.balls.map((ball) => {
    const from = spots.get(ball) ?? spotFor('under');
    const slot = slots.get(ball)!;
    const angle = slotAngle(from.angle, slot);
    const to = { angle, rest: restFor(slot, angle) };
    const both = slot === 'previous' && ball === turn.next && turn.next !== turn.live;
    // Parked on the right edge: the same place as next up, a little under a full turn on.
    const parkAngle = slotAngle(angle, 'next');
    const park = both ? { angle: parkAngle, rest: restFor('next', parkAngle) } : null;
    return { ball, from, to, park };
  });
}

/**
 * The round starting (the walkthrough's teeGo): the live ball is put at the next-up spot first and
 * rolls in from there, so it is seen coming onto the tee rather than up from under the screen.
 */
export function landingStart(move: DialMove): DialSpot {
  return { angle: move.to.angle + SLOT_ANGLE.next, rest: move.to.rest };
}

/** How far the ball turns per degree it travels: it rolls (radius 72) along the dial (380). */
export function rollPerDegree(dialRadius: number, ballRadius: number): number {
  return ((Math.PI / 180) * dialRadius) / ballRadius;
}

/** The ball's turn at a spot. */
export function yawAt(spot: DialSpot, perDegree: number): number {
  return perDegree * (spot.angle - spot.rest);
}

/** Where on screen a ball at `angle` is: the dial's centre plus the radius, turned. */
export function dialPoint(cx: number, cy: number, radius: number, angle: number) {
  const a = (angle * Math.PI) / 180;
  return { x: cx + radius * Math.sin(a), y: cy - radius * Math.cos(a) };
}
