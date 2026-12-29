import { RESULTS } from '../results-layout';
import type { Step } from './step-track';

const S = RESULTS.swipe;

function pastTheEnd(x: number, step: Step): boolean {
  'worklet';
  return (step === 0 && x > 0) || (step === 2 && x < 0);
}

export function cardAt(finger: number, step: Step): number {
  'worklet';
  return pastTheEnd(finger, step) ? finger * S.rubber : finger;
}

export function fingerAt(card: number, step: Step): number {
  'worklet';
  return pastTheEnd(card, step) ? card / S.rubber : card;
}

export function fadeAt(card: number): number {
  'worklet';
  return 1 - (1 - S.faintest) * Math.min(1, Math.abs(card) / S.fadeOver);
}

export function swipedBy(x: number, velocity: number): 1 | -1 | 0 {
  'worklet';
  const flicked = Math.abs(velocity) >= S.flick;
  if (flicked && x * velocity <= 0) return 0;
  if (!flicked && Math.abs(x) < S.distance) return 0;
  return x < 0 ? 1 : -1;
}

export function stepSwipedTo(finger: number, velocity: number, step: Step): Step {
  'worklet';
  return Math.max(0, Math.min(2, step + swipedBy(finger, velocity))) as Step;
}
