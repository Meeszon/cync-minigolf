export type SwipeSide = 'left' | 'right';

interface Swiped {
  x: number;
  velocity: number;
  width: number;
  left: boolean;
  right: boolean;
}

interface SwipeRules {
  distance: number;
  flick: number;
  flickFrom: number;
}

export function pageUnder(x: number, { left, right }: Pick<Swiped, 'left' | 'right'>) {
  'worklet';
  if (x > 0 && left) return 'left';
  if (x < 0 && right) return 'right';
  return null;
}

export function swipeTo(swiped: Swiped, rules: SwipeRules): SwipeSide | null {
  'worklet';
  const { x, velocity, width } = swiped;
  const side = pageUnder(x, swiped);
  if (!side) return null;
  const onward = velocity * Math.sign(x);
  if (onward < -rules.flick) return null;
  const far = Math.abs(x) >= width * rules.distance;
  const flicked = onward > rules.flick && Math.abs(x) >= rules.flickFrom;
  return far || flicked ? side : null;
}

export function fadeUnder(x: number, width: number, most: number): number {
  'worklet';
  return 1 - Math.min(1, Math.abs(x) / width) * most;
}

export function rubberBand(x: number, most: number): number {
  'worklet';
  return Math.sign(x) * most * (1 - 1 / ((Math.abs(x) * 0.55) / most + 1));
}
