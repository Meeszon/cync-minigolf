// The app's one round service and round store. Until the real backend exists, the simulator is
// the round service (docs/DECISIONS.md, Data source); it keeps its round on the device.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { createRoundStore, type RoundState } from './round-store';
import { createSimulator } from './simulator';

const venueRules = () => venues[useVenueStore.getState().venueId].rules;

const simulator = createSimulator({ storage: AsyncStorage, strokeCap: venueRules().strokeCap });

/** DEV TOOL: the dev panel's and strip's hold on the simulated round. */
export const simulatorControls = simulator.controls;

export const roundStore = createRoundStore({
  service: simulator.service,
  storage: AsyncStorage,
  rules: venueRules(),
});

// The game state follows the venue's rules (the dev venue switch changes them).
useVenueStore.subscribe(() => roundStore.getState().setRules(venueRules()));

export function useRound<T>(selector: (state: RoundState) => T): T {
  return useStore(roundStore, selector);
}
