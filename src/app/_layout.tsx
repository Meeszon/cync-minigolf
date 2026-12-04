import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useLoadedVenue } from '@/theme/fonts/use-loaded-venue';
import { ThemeProvider } from '@/theme/theme-provider';
import { useVenueStore } from '@/venue/venue-store';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const venueId = useVenueStore((state) => state.venueId);
  const venue = useLoadedVenue(venueId);

  useEffect(() => {
    if (venue) void SplashScreen.hideAsync();
  }, [venue]);

  if (!venue) return null;

  const groundEnd = venue.brand.gradients.ground.colors.at(-1);

  return (
    <ThemeProvider venue={venue}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: groundEnd } }} />
    </ThemeProvider>
  );
}
