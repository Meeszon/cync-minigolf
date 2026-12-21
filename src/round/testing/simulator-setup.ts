import type { RoundEvent } from '@/domain';
import type { VenueId } from '@/venue/types';

import type { PhoneId, RoundService, RoundSession } from '../round-service';
import { createSimulator, type HoleCount } from '../simulator';
import { memoryStorage } from '../storage';
import { createManualScheduler } from './manual-scheduler';

export function setupSimulator(
  options: { seed?: number; ballCount?: number; holes?: HoleCount; venue?: VenueId } = {},
) {
  const scheduler = createManualScheduler();
  const storage = memoryStorage();
  const { service, controls } = createSimulator({ scheduler, storage });
  const round = controls.startRound({
    seed: options.seed ?? 1,
    ballCount: options.ballCount ?? 4,
    holes: options.holes,
    venue: options.venue,
  });
  return { scheduler, storage, service, controls, round };
}

export async function joinAs(service: RoundService, code: string, phone: PhoneId = 'me') {
  const result = await service.join(code, phone);
  if (!result.ok) throw new Error(`join failed: ${result.reason}`);
  return result;
}

export function collect(session: RoundSession) {
  const events: RoundEvent[] = [];
  const unsubscribe = session.subscribe({ onEvents: (batch) => events.push(...batch) });
  return { events, unsubscribe };
}
