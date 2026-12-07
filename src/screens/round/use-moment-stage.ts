import { useState } from 'react';

import type { MomentStep } from '@/screens/hole-in-one/use-hole-in-one';

/** What the round view does while a hole in one's moment plays over it. */
export function useMomentStage(step: MomentStep | null) {
  // The name and the dial line make room until the turn passes; the coupon dims the list and
  // sends the nav down while it is up.
  const makingRoom = step !== null && step !== 'passed';
  const couponTakeover = step === 'coupon' || step === 'wait';
  // Each pass brings the label back in, even for the same player.
  const momentsPassed = useMomentsPassed(step);
  return { makingRoom, couponTakeover, momentsPassed };
}

/** How many hole in one moments have passed the turn on while this screen is up. */
function useMomentsPassed(step: MomentStep | null): number {
  const [passes, setPasses] = useState({ step, count: 0 });
  if (passes.step !== step) {
    setPasses({ step, count: passes.count + (step === 'passed' ? 1 : 0) });
  }
  return passes.count;
}
