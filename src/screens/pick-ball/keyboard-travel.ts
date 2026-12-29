import type { BallSpot } from '@/components/ball';

export interface KeyboardTravel {
  fromHeight: number;
  toHeight: number;
  fromLift: number;
}

export const KEYBOARD_DOWN: KeyboardTravel = { fromHeight: 0, toHeight: 0, fromLift: 0 };

export interface HeroLift {
  up: number;
  scale: number;
}

export const HERO_AT_REST: HeroLift = { up: 0, scale: 1 };

export interface HeroRoom {
  size: number;
  least: number;
  above: number;
  below: number;
}

export function heroOnTheWay(blockLift: number, room: HeroRoom): HeroLift {
  'worklet';
  const rise = Math.min(blockLift, Math.max(0, room.above));
  const short = Math.max(0, blockLift - rise - room.below);
  const size = Math.max(Math.min(room.least, room.size), room.size - short);
  return { up: rise + (room.size - size) / 2, scale: size / room.size };
}

export function underLift<S extends BallSpot>(spot: S, centre: BallSpot, lift: HeroLift): S {
  const { up, scale } = lift;
  return {
    ...spot,
    x: centre.x + (spot.x - centre.x) / scale,
    y: centre.y + (spot.y - centre.y + up) / scale,
    size: spot.size / scale,
  };
}

export function liftOnTheWay(travel: KeyboardTravel, height: number, restingLift: number): number {
  'worklet';
  const { fromHeight, toHeight, fromLift } = travel;
  if (fromHeight === toHeight) return restingLift;
  const done = Math.min(1, Math.max(0, (height - fromHeight) / (toHeight - fromHeight)));
  return fromLift + (restingLift - fromLift) * done;
}
