import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { venueIds, venues } from '@/venue/venues';
import type { Venue } from '@/venue/types';

import { createTheme } from './theme';
import { ThemeProvider, useTheme, useVenue } from './theme-provider';

function wrapperFor(venue: Venue) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <ThemeProvider venue={venue}>{children}</ThemeProvider>;
  };
}

describe('ThemeProvider', () => {
  it.each(venueIds)('gives %s to useVenue() and useTheme()', async (id) => {
    const venue = venues[id];
    const { result } = await renderHook(() => ({ venue: useVenue(), theme: useTheme() }), {
      wrapper: wrapperFor(venue),
    });

    expect(result.current.venue).toBe(venue);
    expect(result.current.theme.venue).toBe(venue);
    expect(result.current.theme.colors.ink).toBe(venue.brand.colors.ink);
    expect(result.current.theme.gradients.ground).toBe(venue.brand.gradients.ground);
  });

  it('follows a change of venue', async () => {
    let venue = venues.cync;
    const { result, rerender } = await renderHook(() => useVenue(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ThemeProvider venue={venue}>{children}</ThemeProvider>
      ),
    });
    expect(result.current.id).toBe('cync');

    venue = venues.tapins;
    await rerender({});
    expect(result.current.id).toBe('tapins');
  });

  it('throws outside a provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useTheme())).rejects.toThrow(/inside <ThemeProvider>/);
  });
});

describe('createTheme', () => {
  it('sets each venue in its own fonts', () => {
    expect(createTheme(venues.cync, {}).text.title.fontFamily).toBe('Unbounded_700Bold');
    expect(createTheme(venues.par, {}).text.body.fontFamily).toBe('Lexend_400Regular');
    expect(createTheme(venues.tapins, { 'NewKansas-Bold': 1 }).text.title.fontFamily).toBe(
      'NewKansas-Bold',
    );
  });

  it('sets Tap Ins in its fallback fonts when the licensed files are missing', () => {
    const { text } = createTheme(venues.tapins, {});
    expect(text.title.fontFamily).toBe('Fraunces_700Bold');
    expect(text.button.fontFamily).toBe('HankenGrotesk_800ExtraBold');
    expect(text.body.fontFamily).toBe('HankenGrotesk_700Bold');
  });

  it('turns em tracking into points', () => {
    expect(createTheme(venues.cync, {}).text.title.letterSpacing).toBe(-0.5);
    const tapins = createTheme(venues.tapins, {}).text;
    expect(tapins.title.letterSpacing).toBe(1.12);
    expect(tapins.caps).toMatchObject({ letterSpacing: 1.2, textTransform: 'uppercase' });
  });

  it('takes a style’s own spacing from the board, unless the venue fixes its tracking', () => {
    const cync = createTheme(venues.cync, {}).text;
    expect(cync.cue.letterSpacing).toBe(1.8);
    expect(cync.navNumber.letterSpacing).toBe(-0.5);
    expect(cync.sheetTitle.letterSpacing).toBe(0.9);
    expect(cync.listValue.letterSpacing).toBe(0);
    expect(cync.initial.letterSpacing).toBe(0);
    const tapins = createTheme(venues.tapins, {}).text;
    // Tap Ins' display type keeps its own tracking (0.035em; caps 0.1em); its body takes the board's.
    expect(tapins.navNumber.letterSpacing).toBe(0.77);
    expect(tapins.sheetTitle.letterSpacing).toBe(1.4);
    expect(tapins.cue.letterSpacing).toBe(1.8);
  });
});
