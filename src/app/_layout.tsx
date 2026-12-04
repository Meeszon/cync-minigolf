import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { roundStore } from '@/round/app-round';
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

  // Back into the saved round after a relaunch.
  useEffect(() => {
    void roundStore.getState().resume();
  }, []);

  if (!venue) return null;

  const groundEnd = venue.brand.gradients.ground.colors.at(-1);

  return (
    <ThemeProvider venue={venue}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: groundEnd } }}>
        {/*
          Join a round and the round's screens share the ground, so a fade between them reads as
          only the content changing (a stand-in for the Glide, see docs/COMPONENTS.md).
        */}
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="pick-ball" options={{ animation: 'fade' }} />
      </Stack>
    </ThemeProvider>
  );
}
