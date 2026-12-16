export interface KeyboardTravel {
  fromHeight: number;
  toHeight: number;
  fromLift: number;
}

export const KEYBOARD_DOWN: KeyboardTravel = { fromHeight: 0, toHeight: 0, fromLift: 0 };

export function liftOnTheWay(travel: KeyboardTravel, height: number, restingLift: number): number {
  'worklet';
  const { fromHeight, toHeight, fromLift } = travel;
  if (fromHeight === toHeight) return restingLift;
  const done = Math.min(1, Math.max(0, (height - fromHeight) / (toHeight - fromHeight)));
  return fromLift + (restingLift - fromLift) * done;
}
