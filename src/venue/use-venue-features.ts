import { useTheme } from '@/theme/theme-provider';

import type { VenueFeatures } from './types';
import { useVenueStore } from './venue-store';

export function useVenueFeatures(): VenueFeatures {
  const { features } = useTheme().venue;
  const overrides = useVenueStore((state) => state.featureOverrides);
  return { ...features, ...overrides };
}
