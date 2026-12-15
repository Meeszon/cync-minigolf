import { createStore, type StoreApi } from 'zustand/vanilla';

import { systemScheduler, type Scheduler } from '@/round/scheduler';

/** Whether the fake services reach their server: the dev panel and, on web, the browser drop it. */
export type FakeNetwork = StoreApi<{ online: boolean }>;

export function createFakeNetwork(): FakeNetwork {
  return createStore(() => ({ online: true }));
}

/** How long a fake request waits for an answer that never comes. */
const UNANSWERED_MS = 1200;

export const isOffline = (network?: FakeNetwork) => network?.getState().online === false;

/** Rejects like a request that got no answer. */
export function unanswered(scheduler: Scheduler = systemScheduler): Promise<never> {
  return new Promise<never>((_, reject) => {
    scheduler.schedule(() => reject(new Error('No connection')), UNANSWERED_MS);
  });
}
