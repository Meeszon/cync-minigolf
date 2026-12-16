// Angles only count down, so a ball never rolls back across the screen.

import type { BallId } from '@/domain';

type DialSlot = 'live' | 'next' | 'previous' | 'under';

export const SLOT_ANGLE: Readonly<Record<DialSlot, number>> = {
  live: 0,
  next: 54,
  previous: -54,
  under: -180,
};

export interface DialSpot {
  angle: number;
  rest: number;
}

interface DialMove {
  ball: BallId;
  from: DialSpot;
  to: DialSpot;
  park: DialSpot | null;
}

export function slotAngle(from: number, slot: DialSlot): number {
  const at = SLOT_ANGLE[slot];
  return at + 360 * Math.floor((from - at) / 360);
}

function restFor(slot: DialSlot, angle: number): number {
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

interface DialTurn {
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

export function landingStart(move: DialMove): DialSpot {
  return { angle: move.to.angle + SLOT_ANGLE.next, rest: move.to.rest };
}

export function rollPerDegree(dialRadius: number, ballRadius: number): number {
  return ((Math.PI / 180) * dialRadius) / ballRadius;
}

export function yawAt(spot: DialSpot, perDegree: number): number {
  return perDegree * (spot.angle - spot.rest);
}

export function dialPoint(cx: number, cy: number, radius: number, angle: number) {
  'worklet';
  const a = (angle * Math.PI) / 180;
  return { x: cx + radius * Math.sin(a), y: cy - radius * Math.cos(a) };
}
