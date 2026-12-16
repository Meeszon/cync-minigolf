import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { useReducedMotion } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { loadGlyphFont, preloadBallArt } from '@/components/ball';
import { cssGradient } from '@/components/ground';
import { glideStackOptions } from '@/components/motion';
import { ErrorView } from '@/components/screen/error-view';
import { LoadingView } from '@/components/screen/loading-view';
import { removePageSplash } from '@/components/screen/page-splash';
import { SafeArea } from '@/components/screen/safe-area';
import { DevTools } from '@/dev/dev-tools';
import { reportError } from '@/monitoring/report-error';
import { roundStore, useRound } from '@/round/app-round';
import { OrderLayer } from '@/screens/order/order-layer';
import { useLoadedVenue } from '@/theme/fonts/use-loaded-venue';
import { ThemeProvider } from '@/theme/theme-provider';
import { useCourse } from '@/venue/app-course';
import { groundCourse, withCourse } from '@/venue/course';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

void SplashScreen.preventAutoHideAsync();

// A table's code can open the app on Order: Join is then under it.
export const unstable_settings = { anchor: 'index' };

// In place of the whole layout, so it brings its own theme (the venue's, before any course).
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const copy = useCopy();
  const venueId = useVenueStore((state) => state.venueId);
  useEffect(() => reportError(error), [error]);
  return (
    <ThemeProvider venue={venues[venueId]}>
      <ErrorView
        title={copy.error.title}
        line={copy.error.line}
        retryLabel={copy.error.retry}
        onRetry={() => void retry()}
      />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const venueId = useVenueStore((state) => state.venueId);
  const loaded = useLoadedVenue(venueId);
  const picked = useCourse((state) => state.courseId);
  const courseReady = useCourse((state) => state.ready);
  const round = useRound((state) => state.round);
  const courseId = groundCourse(round, picked);
  // The course's colours, so every screen plays on its ground.
  const venue = useMemo(
    () => (loaded && courseReady ? withCourse(loaded, courseId) : null),
    [courseId, courseReady, loaded],
  );
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (venue) void SplashScreen.hideAsync();
  }, [venue]);

  // Built early: building them on first use held up the Glide into Pick your ball.
  useEffect(() => {
    if (!venue) return;
    const timer = setTimeout(() => void preloadBallArt(venue), 400);
    return () => clearTimeout(timer);
  }, [venue]);

  // Fetched at once: a relaunch can go straight back to the round, whose dial needs it.
  useEffect(() => {
    void loadGlyphFont(venues[venueId]);
  }, [venueId]);

  useEffect(() => {
    void roundStore.getState().resume();
  }, []);

  // The loading view below looks like the web page's splash, so it hands over unseen.
  useEffect(removePageSplash, []);

  // On iOS the native splash still covers this until the venue is ready.
  if (!venue) {
    return (
      <ThemeProvider venue={venues[venueId]}>
        <LoadingView mark />
      </ThemeProvider>
    );
  }

  const glide = glideStackOptions(reduceMotion);

  // The screens' own ground behind them, so a screen swap never flashes a darker colour.
  const ground = cssGradient(venue.brand.gradients.ground);

  return (
    <SafeArea>
      <GestureHandlerRootView style={styles.root}>
        <KeyboardProvider>
          <ThemeProvider venue={venue}>
            <StatusBar style="light" />
            <Stack
              screenOptions={{ headerShown: false, contentStyle: { backgroundImage: ground } }}
            >
              <Stack.Screen name="index" options={glide} />
              <Stack.Screen name="pick-course" options={glide} />
              <Stack.Screen name="pick-ball" options={glide} />
              <Stack.Screen name="round" options={glide} />
              <Stack.Screen name="group" options={glide} />
              <Stack.Screen
                name="order"
                options={{ presentation: 'transparentModal', animation: 'none' }}
              />
              <Stack.Screen name="results" options={glide} />
              <Stack.Screen name="share" options={glide} />
              <Stack.Screen name="return-balls" options={glide} />
              <Stack.Screen name="stats" options={glide} />
            </Stack>
            <OrderLayer />
            <DevTools />
          </ThemeProvider>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
