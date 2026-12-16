import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { venues } from '@/venue/venues';

import { createTheme } from './theme';
import { ThemeProvider, useTheme, useVenue } from './theme-provider';

describe('ThemeProvider', () => {
  it('gives the venue and its theme, and follows a change of venue', async () => {
    let venue = venues.cync;
    const { result, rerender } = await renderHook(
      () => ({ venue: useVenue(), theme: useTheme() }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ThemeProvider venue={venue}>{children}</ThemeProvider>
        ),
      },
    );
    expect(result.current.venue).toBe(venues.cync);
    expect(result.current.theme.colors.ink).toBe(venues.cync.brand.colors.ink);

    venue = venues.tapins;
    await rerender({});
    expect(result.current.venue).toBe(venues.tapins);
    expect(result.current.theme.gradients.ground).toBe(venues.tapins.brand.gradients.ground);
  });

  it('throws outside a provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useTheme())).rejects.toThrow(/inside <ThemeProvider>/);
  });
});

describe('createTheme', () => {
  it('sets a licensed face only when its file is linked', () => {
    const linked = createTheme(venues.tapins, { 'NewKansas-Bold': 1 }).text.title.fontFamily;
    expect(linked).toBe('NewKansas-Bold');
    expect(createTheme(venues.tapins, {}).text.title.fontFamily).toBe('Fraunces_700Bold');
  });

  it('puts display capitals mid-line in every face, as Unbounded sets them', () => {
    expect(createTheme(venues.cync, {}).text.keyDigit.transform).toBeUndefined();
    const sandvalley = createTheme(venues.sandvalley, {}).text;
    expect(sandvalley.keyDigit.transform).toEqual([{ translateY: -0.53 }]);
    expect(sandvalley.body.transform).toBeUndefined();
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
