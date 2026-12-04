import { createContext, use, useMemo, type ReactNode } from 'react';

import type { Venue } from '@/venue/types';

import { licensedFontAssets } from './fonts/licensed-fonts';
import { createTheme, type Theme } from './theme';

const ThemeContext = createContext<Theme | null>(null);

interface ThemeProviderProps {
  venue: Venue;
  children: ReactNode;
}

/** Provides the venue and its theme. Screens read colours, fonts and rules from here only. */
export function ThemeProvider({ venue, children }: ThemeProviderProps) {
  const theme = useMemo(() => createTheme(venue, licensedFontAssets), [venue]);
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) {
    throw new Error('useTheme() must be used inside <ThemeProvider>.');
  }
  return theme;
}

export function useVenue(): Venue {
  return useTheme().venue;
}
