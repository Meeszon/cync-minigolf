import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { preloadBallArt } from '@/components/ball';
import { cssGradient } from '@/components/ground';
import { glideStackOptions } from '@/components/motion';
import { roundStore } from '@/round/app-round';
import { useLoadedVenue } from '@/theme/fonts/use-loaded-venue';
import { ThemeProvider } from '@/theme/theme-provider';
import { useVenueStore } from '@/venue/venue-store';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const venueId = useVenueStore((state) => state.venueId);
  const venue = useLoadedVenue(venueId);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (venue) void SplashScreen.hideAsync();
  }, [venue]);

  // The balls' shader, prints and dimple map, made while Join a round is up rather than when
  // Pick your ball first needs them (that held up the Glide into it).
  useEffect(() => {
    if (!venue) return;
    const timer = setTimeout(() => void preloadBallArt(venue), 400);
    return () => clearTimeout(timer);
  }, [venue]);

  // Back into the saved round after a relaunch.
  useEffect(() => {
    void roundStore.getState().resume();
  }, []);

  if (!venue) return null;

  const glide = glideStackOptions(reduceMotion);

  // Behind every screen the same ground as the screens draw, so a screen swap never shows a
  // different (darker) colour for a frame.
  const ground = cssGradient(venue.brand.gradients.ground);

  return (
    <ThemeProvider venue={venue}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundImage: ground } }}>
        {/*
          Join a round and the round's screens share the ground: the stack cross-fades them while
          each screen glides its own content out and in (the Glide, components/motion).
        */}
        <Stack.Screen name="index" options={glide} />
        <Stack.Screen name="pick-ball" options={glide} />
        <Stack.Screen name="your-group" options={glide} />
      </Stack>
    </ThemeProvider>
  );
}
