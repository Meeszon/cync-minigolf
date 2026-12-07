// Until the backend exists, the simulator is the round service (docs/DECISIONS.md, Data source).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { createRoundStore, type RoundState } from './round-store';
import { createSimulator } from './simulator';

const venueRules = () => venues[useVenueStore.getState().venueId].rules;

const simulator = createSimulator({ storage: AsyncStorage, strokeCap: venueRules().strokeCap });

export const simulatorControls = simulator.controls;

export const roundStore = createRoundStore({
  service: simulator.service,
  storage: AsyncStorage,
  rules: venueRules(),
});

useVenueStore.subscribe(() => roundStore.getState().setRules(venueRules()));

export function useRound<T>(selector: (state: RoundState) => T): T {
  return useStore(roundStore, selector);
}
