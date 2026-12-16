import { create } from 'zustand';

import { DEFAULT_VENUE_ID } from './venues';
import type { VenueFeatures, VenueId } from './types';

interface VenueState {
  venueId: VenueId;
  setVenueId: (venueId: VenueId) => void;
  featureOverrides: Partial<VenueFeatures>;
  setFeatureOverride: (feature: keyof VenueFeatures, on: boolean | undefined) => void;
}

export const useVenueStore = create<VenueState>()((set) => ({
  venueId: DEFAULT_VENUE_ID,
  setVenueId: (venueId) => set({ venueId }),
  featureOverrides: {},
  setFeatureOverride: (feature, on) =>
    set((state) => {
      const next = { ...state.featureOverrides };
      if (on === undefined) delete next[feature];
      else next[feature] = on;
      return { featureOverrides: next };
    }),
}));
