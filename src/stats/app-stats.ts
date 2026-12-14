import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import type { RoundStore } from '@/round/round-store';
import { useVenueStore } from '@/venue/venue-store';

import { createStatsStore, followRounds, type StatsState } from './stats-store';

export const statsStore = createStatsStore(AsyncStorage);

export function followFinishedRounds(rounds: RoundStore) {
  followRounds(rounds, statsStore, () => useVenueStore.getState().venueId, Date.now);
}

export function useStats<T>(selector: (state: StatsState) => T): T {
  return useStore(statsStore, selector);
}
