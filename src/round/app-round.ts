// Until the backend exists, the simulator is the round service (docs/DECISIONS.md, Data source).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { followFinishedRounds } from '@/stats/app-stats';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { createRoundStore, type RoundState } from './round-store';
import { createSimulator, deskRoundFrom } from './simulator';

const venueRules = () => venues[useVenueStore.getState().venueId].rules;

const simulator = createSimulator({
  storage: AsyncStorage,
  strokeCap: venueRules().strokeCap,
  // Read one by one: Expo inlines only literal `process.env.EXPO_PUBLIC_*` reads.
  deskRound: deskRoundFrom({
    joinCode: process.env.EXPO_PUBLIC_SIM_JOIN_CODE,
    speed: process.env.EXPO_PUBLIC_SIM_SPEED,
    seed: process.env.EXPO_PUBLIC_SIM_SEED,
  }),
});

export const simulatorControls = simulator.controls;

export const roundStore = createRoundStore({
  service: simulator.service,
  storage: AsyncStorage,
  rules: venueRules(),
});

useVenueStore.subscribe(() => roundStore.getState().setRules(venueRules()));

followFinishedRounds(roundStore);

export function useRound<T>(selector: (state: RoundState) => T): T {
  return useStore(roundStore, selector);
}
