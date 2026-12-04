import { loadAsync } from 'expo-font';
import { useEffect, useState } from 'react';

import { venueFontAssets } from '@/theme/theme';
import { venues } from '@/venue/venues';
import type { Venue, VenueId } from '@/venue/types';

import { licensedFontAssets } from './licensed-fonts';

/**
 * Loads the fonts of the selected venue and returns that venue once they are ready. Until then
 * it returns the previous venue (or null at launch), so a venue switch never shows unloaded fonts.
 */
export function useLoadedVenue(venueId: VenueId): Venue | null {
  const [loaded, setLoaded] = useState<Venue | null>(null);

  useEffect(() => {
    let cancelled = false;
    const venue = venues[venueId];
    const show = () => {
      if (!cancelled) setLoaded(venue);
    };
    loadAsync(venueFontAssets(venue, licensedFontAssets)).then(show, (error: unknown) => {
      console.warn(`Fonts for ${venue.name} failed to load; using system fonts.`, error);
      show();
    });
    return () => {
      cancelled = true;
    };
  }, [venueId]);

  return loaded;
}
