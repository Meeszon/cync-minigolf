import type { TextStyle } from 'react-native';

import type { FontFace } from './font-faces';

/** A face's vertical metrics, in font units, read from its file. */
export interface FontMetrics {
  unitsPerEm: number;
  /** hhea ascender and descender (descender negative): the line box iOS lays a line out in. */
  ascender: number;
  descender: number;
  /** OS/2 sCapHeight: how tall a capital's ink stands on the baseline. */
  capHeight: number;
}

const unbounded: FontMetrics = { unitsPerEm: 1000, ascender: 995, descender: -245, capHeight: 750 };
const lexend: FontMetrics = { unitsPerEm: 1000, ascender: 1000, descender: -250, capHeight: 700 };
const fraunces: FontMetrics = {
  unitsPerEm: 2000,
  ascender: 1956,
  descender: -510,
  capHeight: 1400,
};
const hanken: FontMetrics = { unitsPerEm: 1000, ascender: 1000, descender: -303, capHeight: 697 };
const area: FontMetrics = { unitsPerEm: 1000, ascender: 950, descender: -250, capHeight: 780 };
const newKansas = (capHeight: number): FontMetrics => ({
  unitsPerEm: 1000,
  ascender: 964,
  descender: -264,
  capHeight,
});

/**
 * Every face the app can use, keyed by the family it is registered under (a licensed face, or
 * its free stand-in when the file is not linked). Read from the font files' head, hhea and OS/2
 * tables (the Google faces from @expo-google-fonts, the licensed ones from assets/fonts/licensed/).
 * Every face has a line gap of 0, so iOS's natural line is exactly ascender − descender.
 */
export const fontMetrics: Readonly<Record<FontFace, FontMetrics>> = {
  Unbounded_400Regular: unbounded,
  Unbounded_500Medium: unbounded,
  Unbounded_600SemiBold: unbounded,
  Unbounded_700Bold: unbounded,
  Lexend_400Regular: lexend,
  Lexend_500Medium: lexend,
  Lexend_600SemiBold: lexend,
  Lexend_700Bold: lexend,
  Fraunces_500Medium: fraunces,
  Fraunces_600SemiBold: fraunces,
  Fraunces_700Bold: fraunces,
  HankenGrotesk_700Bold: hanken,
  HankenGrotesk_800ExtraBold: hanken,
  HankenGrotesk_900Black: hanken,
  'NewKansas-Medium': newKansas(709),
  'NewKansas-SemiBold': newKansas(712),
  'NewKansas-Bold': newKansas(716),
  'AreaNormal-Bold': area,
  'AreaNormal-Extrabold': area,
  'AreaNormal-Black': area,
  'AreaNormal-Extrablack': area,
};

function metricsOf(family: string | undefined): FontMetrics | undefined {
  return family === undefined ? undefined : (fontMetrics as Record<string, FontMetrics>)[family];
}

/**
 * How far (in em, down positive) a capital sits from the middle of the font's natural line box:
 * the box's centre minus the capital's ink centre, (−descender − ascender + capHeight) / 2.
 */
export function capCentreOffset(metrics: FontMetrics): number {
  const { unitsPerEm, ascender, descender, capHeight } = metrics;
  return (-descender - ascender + capHeight) / 2 / unitsPerEm;
}

/**
 * A text style that puts a single capital (an initial) on the exact centre of whatever centres
 * the text, in any venue's font:
 * - no lineHeight: the line box is the font's own (ascender − descender). A lineHeight smaller
 *   than that (the board's 12/12) makes iOS skip React Native's centring baseline offset and
 *   squeeze the line, so the letter lands wherever that font's ascender and descender put it.
 * - the capital's ink moved onto the line box's centre, from the face's own metrics.
 * - no letter-spacing: iOS adds it after the last letter too, pushing a lone letter left.
 */
export function centredGlyphStyle(base: TextStyle): TextStyle {
  const { fontFamily, fontSize = 14, fontWeight, textTransform } = base;
  const metrics = metricsOf(fontFamily);
  const offset = metrics ? Math.round(capCentreOffset(metrics) * fontSize * 100) / 100 : 0;
  return {
    fontFamily,
    fontSize,
    fontWeight,
    textTransform,
    letterSpacing: 0,
    textAlign: 'center',
    includeFontPadding: false,
    ...(offset !== 0 && { transform: [{ translateY: offset }] }),
  };
}

/**
 * A text style that puts a number (one or two lining digits, e.g. the hole in the nav's ring) on
 * the exact centre of whatever centres it, in any venue's font, keeping the style's tracking:
 * - no lineHeight: the font's own line box (see centredGlyphStyle; a lineHeight under it, as the
 *   board's 20/20, made iOS drop the centring and the digits sat low).
 * - the digits' ink moved onto the line box's centre. Every display face's digits are lining and
 *   stand as tall as its capitals (measured: their flat tops are within 0.15 pt of the cap height
 *   at 20 pt in Unbounded, New Kansas and Fraunces), so the capital's offset is the digits' too.
 * - the tracking kept between digits, and the space iOS adds after the last one made up for
 *   (the digits moved half of it towards it), so the ink sits on the middle of its advance.
 */
export function centredNumberStyle(base: TextStyle): TextStyle {
  const { fontFamily, fontSize = 14, fontWeight, letterSpacing = 0 } = base;
  const metrics = metricsOf(fontFamily);
  const offset = metrics ? Math.round(capCentreOffset(metrics) * fontSize * 100) / 100 : 0;
  const trailing = Math.round((letterSpacing / 2) * 100) / 100;
  const transform = [
    ...(trailing !== 0 ? [{ translateX: trailing }] : []),
    ...(offset !== 0 ? [{ translateY: offset }] : []),
  ];
  return {
    fontFamily,
    fontSize,
    fontWeight,
    letterSpacing,
    textAlign: 'center',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
    ...(transform.length > 0 && { transform }),
  };
}
