import { create } from 'zustand';

import { DEFAULT_VENUE_ID } from './venues';
import type { VenueId } from './types';

interface VenueState {
  venueId: VenueId;
  setVenueId: (venueId: VenueId) => void;
}

/** The selected venue. Fixed per app in production; the dev venue switch changes it. */
export const useVenueStore = create<VenueState>()((set) => ({
  venueId: DEFAULT_VENUE_ID,
  setVenueId: (venueId) => set({ venueId }),
}));
