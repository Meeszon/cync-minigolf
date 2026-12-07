import { create } from 'zustand';

import { useTheme } from '@/theme/theme-provider';

import { DEFAULT_VENUE_ID } from './venues';
import type { VenueFeatures, VenueId } from './types';

interface VenueState {
  venueId: VenueId;
  setVenueId: (venueId: VenueId) => void;
  /**
   * DEV TOOL: features switched away from the venue's own (the dev panel's "Coupon off"), to try
   * a venue without one. Empty in production.
   */
  featureOverrides: Partial<VenueFeatures>;
  setFeatureOverride: (feature: keyof VenueFeatures, on: boolean | undefined) => void;
}

/** The selected venue. Fixed per app in production; the dev venue switch changes it. */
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

/** The current venue's features, with any dev override on top. */
export function useVenueFeatures(): VenueFeatures {
  const { features } = useTheme().venue;
  const overrides = useVenueStore((state) => state.featureOverrides);
  return { ...features, ...overrides };
}
