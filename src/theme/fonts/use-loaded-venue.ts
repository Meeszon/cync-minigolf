import { loadAsync } from 'expo-font';
import { useEffect, useState } from 'react';

import { venueFontAssets } from '@/theme/theme';
import { venues } from '@/venue/venues';
import type { Venue, VenueId } from '@/venue/types';

import { licensedFontAssets } from './licensed-fonts';
import { loadWebFonts } from './web-fonts';

// A slow kit shows the stand-ins first and swaps in when it lands.
const WEB_FONT_WAIT_MS = 2500;

function withoutWebFonts(venue: Venue): Venue {
  if (venue.brand.webFontKit === undefined) return venue;
  const type = Object.fromEntries(
    Object.entries(venue.brand.type).map(([role, { webFaces: _web, ...typeface }]) => [
      role,
      typeface,
    ]),
  ) as Venue['brand']['type'];
  const { webFontKit: _kit, ...brand } = venue.brand;
  return { ...venue, brand: { ...brand, type } };
}

/** Returns the previous venue until the fonts are ready, so a switch never shows unloaded fonts. */
export function useLoadedVenue(venueId: VenueId): Venue | null {
  const [loaded, setLoaded] = useState<Venue | null>(null);

  useEffect(() => {
    let cancelled = false;
    const venue = venues[venueId];
    const show = (webFonts: boolean) => {
      if (!cancelled) setLoaded(webFonts ? venue : withoutWebFonts(venue));
    };
    const fonts = loadAsync(venueFontAssets(venue, licensedFontAssets)).catch((error: unknown) => {
      console.warn(`Fonts for ${venue.name} failed to load; using system fonts.`, error);
    });
    const webFonts = loadWebFonts(venue);
    const waited = new Promise<boolean>((resolve) => {
      setTimeout(() => resolve(false), WEB_FONT_WAIT_MS);
    });
    void fonts.then(() => Promise.race([webFonts, waited])).then(show);
    void Promise.all([webFonts, fonts]).then(([ready]) => {
      if (ready) show(true);
    });
    return () => {
      cancelled = true;
    };
  }, [venueId]);

  return loaded;
}
