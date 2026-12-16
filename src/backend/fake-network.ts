import { createStore, type StoreApi } from 'zustand/vanilla';

import { systemScheduler, type Scheduler } from '@/round/scheduler';

export type FakeNetwork = StoreApi<{ online: boolean }>;

export function createFakeNetwork(): FakeNetwork {
  return createStore(() => ({ online: true }));
}

const UNANSWERED_MS = 1200;

export const isOffline = (network?: FakeNetwork) => network?.getState().online === false;

export function unanswered(scheduler: Scheduler = systemScheduler): Promise<never> {
  return new Promise<never>((_, reject) => {
    scheduler.schedule(() => reject(new Error('No connection')), UNANSWERED_MS);
  });
}
