import { sheetLayout } from './sheet-layout';

const { distance, flick, give } = sheetLayout.drag;

interface LetGo {
  pulled: number;
  cardHeight: number;
  velocity: number;
}

export function closesWhenLetGo({ pulled, cardHeight, velocity }: LetGo): boolean {
  'worklet';
  if (pulled <= 0 || velocity <= -flick) return false;
  return velocity >= flick || pulled > cardHeight * distance;
}

export function draggedTo(from: number, moved: number, travel: number): number {
  'worklet';
  const top = Math.max(1, from);
  const p = from - moved / travel;
  if (p <= top) return Math.max(0, p);
  const over = (p - top) * travel;
  return top + (over * give) / (give + over) / travel;
}

export interface Grab {
  p: number;
  scrim: number;
}

export function scrimAt(p: number, grab: Grab): number {
  'worklet';
  if (p >= 1) return 1;
  if (p <= grab.p) return (grab.scrim * p) / Math.max(grab.p, 0.001);
  return grab.scrim + ((1 - grab.scrim) * (p - grab.p)) / (1 - grab.p);
}
