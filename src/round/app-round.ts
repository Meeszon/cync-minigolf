// The app's one round service and round store. Until the real backend exists, the simulator is
// the round service (docs/DECISIONS.md, Data source); it keeps its round on the device.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { createRoundStore, type RoundState } from './round-store';
import { SimulatorRoundService } from './simulator';

const venueRules = () => venues[useVenueStore.getState().venueId].rules;

export const simulator = new SimulatorRoundService({
  storage: AsyncStorage,
  strokeCap: venueRules().strokeCap,
});

export const roundStore = createRoundStore({
  service: simulator,
  storage: AsyncStorage,
  rules: venueRules(),
});

// The game state follows the venue's rules (the dev venue switch changes them).
useVenueStore.subscribe(() => roundStore.getState().setRules(venueRules()));

export function useRound<T>(selector: (state: RoundState) => T): T {
  return useStore(roundStore, selector);
}
