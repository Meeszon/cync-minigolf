import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from '@/theme/theme-provider';
import type { Venue } from '@/venue/types';
import { venues } from '@/venue/venues';

const iphone13Mini = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 50, left: 0, right: 0, bottom: 34 },
};

export function providersFor(venue: Venue = venues.cync) {
  return function Providers({ children }: { children: ReactNode }) {
    return (
      <GestureHandlerRootView>
        <SafeAreaProvider initialMetrics={iphone13Mini}>
          <ThemeProvider venue={venue}>{children}</ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  };
}
