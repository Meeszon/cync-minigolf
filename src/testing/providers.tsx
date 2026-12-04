// Test helper: the providers every screen and component needs, on a 13 mini.

import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from '@/theme/theme-provider';
import type { Venue } from '@/venue/types';
import { venues } from '@/venue/venues';

const metrics = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 50, left: 0, right: 0, bottom: 34 },
};

export function providersFor(venue: Venue = venues.cync) {
  return function Providers({ children }: { children: ReactNode }) {
    return (
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider venue={venue}>{children}</ThemeProvider>
      </SafeAreaProvider>
    );
  };
}
