import { createStore, type StoreApi } from 'zustand/vanilla';

import type { GameState } from '@/domain';
import type { RoundStore } from '@/round/round-store';
import type { KeyValueStorage } from '@/round/storage';

import { keepRound, phoneRoundOf } from './phone-rounds';
import type { PhoneRound } from './types';

export const PHONE_ROUNDS_KEY = 'stats.phoneRounds';

export interface StatsState {
  /** This phone's finished rounds of the last month, every venue. */
  phoneRounds: PhoneRound[];
}

export type StatsStore = StoreApi<StatsState> & {
  /** Saved for the next launch. */
  keep(round: PhoneRound, now: number): Promise<void>;
};

export function createStatsStore(storage: KeyValueStorage): StatsStore {
  const store = createStore<StatsState>()(() => ({ phoneRounds: [] }));
  const loaded = storage
    .getItem(PHONE_ROUNDS_KEY)
    .then((saved) => {
      const rounds = saved ? (JSON.parse(saved) as PhoneRound[]) : [];
      store.setState({ phoneRounds: [...rounds, ...store.getState().phoneRounds] });
    })
    .catch(() => undefined);

  const keep = async (round: PhoneRound, now: number) => {
    await loaded;
    const phoneRounds = keepRound(store.getState().phoneRounds, round, now);
    store.setState({ phoneRounds });
    await storage.setItem(PHONE_ROUNDS_KEY, JSON.stringify(phoneRounds)).catch(() => undefined);
  };
  return Object.assign(store, { keep });
}

/** Keeps every round this phone sees end, and its later fixes; the round store lets go of it at Join. */
export function followRounds(
  rounds: RoundStore,
  stats: StatsStore,
  venueId: () => string,
  clock: () => number,
): () => void {
  let seen: GameState | null = null;
  return rounds.subscribe(({ round, game, claimedBall }) => {
    if (!round || !game || game === seen) return;
    seen = game;
    const now = clock();
    const kept = phoneRoundOf({ round, game, claimedBall, venueId: venueId(), endedAt: now });
    if (kept) void stats.keep(kept, now);
  });
}
