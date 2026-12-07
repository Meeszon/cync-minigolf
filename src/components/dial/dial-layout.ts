// Angles are degrees clockwise from twelve o'clock and only ever count down, so a ball always rolls
// the same way round and never back across the screen, even when a ball is taken out of turn.

import type { BallId } from '@/domain';

export type DialSlot = 'live' | 'next' | 'previous' | 'under';

export const SLOT_ANGLE: Readonly<Record<DialSlot, number>> = {
  live: 0,
  next: 54,
  previous: -54,
  under: -180,
};

export interface DialSpot {
  angle: number;
  /** The angle at which this ball is in the live spot, print upright. */
  rest: number;
}

export interface DialMove {
  ball: BallId;
  from: DialSpot;
  to: DialSpot;
  /**
   * When the ball that just played is also next up, it rolls off left like the others, then is
   * parked here out of sight.
   */
  park: DialSpot | null;
}

/** The angle `slot` is at, at or below `from`: a ball in its slot stays where it is. */
export function slotAngle(from: number, slot: DialSlot): number {
  const at = SLOT_ANGLE[slot];
  return at + 360 * Math.floor((from - at) / 360);
}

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

export function spotFor(slot: DialSlot): DialSpot {
  const angle = SLOT_ANGLE[slot];
  return { angle, rest: restFor(slot, angle) };
}

export interface DialTurn {
  balls: readonly BallId[];
  live: BallId | null;
  next: BallId | null;
  previous: BallId | null;
}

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

/** Balls already in their slot stay (from and to are the same). */
export function planTurn(spots: ReadonlyMap<BallId, DialSpot>, turn: DialTurn): DialMove[] {
  const slots = dialSlots(turn);
  return turn.balls.map((ball) => {
    const from = spots.get(ball) ?? spotFor('under');
    const slot = slots.get(ball)!;
    const angle = slotAngle(from.angle, slot);
    const to = { angle, rest: restFor(slot, angle) };
    const both = slot === 'previous' && ball === turn.next && turn.next !== turn.live;
    const parkAngle = slotAngle(angle, 'next');
    const park = both ? { angle: parkAngle, rest: restFor('next', parkAngle) } : null;
    return { ball, from, to, park };
  });
}

/** The first live ball starts at the next-up spot, so it is seen rolling onto the tee. */
export function landingStart(move: DialMove): DialSpot {
  return { angle: move.to.angle + SLOT_ANGLE.next, rest: move.to.rest };
}

/** Radians of yaw per degree travelled, so the ball rolls as far as it travels. */
export function rollPerDegree(dialRadius: number, ballRadius: number): number {
  return ((Math.PI / 180) * dialRadius) / ballRadius;
}

export function yawAt(spot: DialSpot, perDegree: number): number {
  return perDegree * (spot.angle - spot.rest);
}

export function dialPoint(cx: number, cy: number, radius: number, angle: number) {
  const a = (angle * Math.PI) / 180;
  return { x: cx + radius * Math.sin(a), y: cy - radius * Math.cos(a) };
}
