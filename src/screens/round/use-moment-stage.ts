import { useState } from 'react';

import type { MomentStep } from '@/screens/hole-in-one/use-hole-in-one';

/** What the round view does while a hole in one's moment plays over it. */
export function useMomentStage(step: MomentStep | null) {
  const makingRoom = step !== null && step !== 'passed';
  const couponTakeover = step === 'coupon' || step === 'wait';
  const momentsPassed = useMomentsPassed(step);
  return { makingRoom, couponTakeover, momentsPassed };
}

function useMomentsPassed(step: MomentStep | null): number {
  const [passes, setPasses] = useState({ step, count: 0 });
  if (passes.step !== step) {
    setPasses({ step, count: passes.count + (step === 'passed' ? 1 : 0) });
  }
  return passes.count;
}
