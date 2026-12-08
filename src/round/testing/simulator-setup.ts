import type { RoundEvent } from '@/domain';

import type { PhoneId, RoundService, RoundSession } from '../round-service';
import { createSimulator, type HoleCount } from '../simulator';
import { memoryStorage } from '../storage';
import { createManualScheduler } from './manual-scheduler';

/** A simulator with a round started, on a manual clock and in memory. */
export function setupSimulator(
  options: { seed?: number; ballCount?: number; holes?: HoleCount } = {},
) {
  const scheduler = createManualScheduler();
  const storage = memoryStorage();
  const { service, controls } = createSimulator({ scheduler, storage });
  const round = controls.startRound({
    seed: options.seed ?? 1,
    ballCount: options.ballCount ?? 4,
    holes: options.holes,
  });
  return { scheduler, storage, service, controls, round };
}

export async function joinAs(service: RoundService, code: string, phone: PhoneId = 'me') {
  const result = await service.join(code, phone);
  if (!result.ok) throw new Error(`join failed: ${result.reason}`);
  return result;
}

/** Subscribes and collects every event the session hands out. */
export function collect(session: RoundSession) {
  const events: RoundEvent[] = [];
  const unsubscribe = session.subscribe({ onEvents: (batch) => events.push(...batch) });
  return { events, unsubscribe };
}
