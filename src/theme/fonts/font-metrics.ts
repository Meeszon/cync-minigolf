import type { TextStyle } from 'react-native';

import type { FontFace } from './font-faces';

interface FontMetrics {
  unitsPerEm: number;
  /** hhea: the line box iOS lays a line out in. */
  ascender: number;
  descender: number;
  /** OS/2 sCapHeight. */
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
const libreFranklin: FontMetrics = {
  unitsPerEm: 1000,
  ascender: 966,
  descender: -246,
  capHeight: 742,
};
const besley: FontMetrics = { unitsPerEm: 2000, ascender: 2500, descender: -850, capHeight: 1500 };
// OPEN: Clarendon Wide licence. Besley's until the file is in; the test then checks it against it.
const clarendonWide: FontMetrics = besley;
const newKansas = (capHeight: number): FontMetrics => ({
  unitsPerEm: 1000,
  ascender: 964,
  descender: -264,
  capHeight,
});

/** From the font files' head, hhea and OS/2 tables. Every line gap is 0. */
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
  LibreFranklin_400Regular: libreFranklin,
  LibreFranklin_500Medium: libreFranklin,
  LibreFranklin_600SemiBold: libreFranklin,
  LibreFranklin_700Bold: libreFranklin,
  Besley_400Regular: besley,
  'NewKansas-Medium': newKansas(709),
  'NewKansas-SemiBold': newKansas(712),
  'NewKansas-Bold': newKansas(716),
  'AreaNormal-Bold': area,
  'AreaNormal-Extrabold': area,
  'AreaNormal-Black': area,
  'AreaNormal-Extrablack': area,
  'ClarendonWide-Regular': clarendonWide,
};

function metricsOf(family: string | undefined): FontMetrics | undefined {
  return family === undefined ? undefined : (fontMetrics as Record<string, FontMetrics>)[family];
}

/** Em, down positive, from the line box's middle to a capital's ink centre. */
export function capCentreOffset(metrics: FontMetrics): number {
  const { unitsPerEm, ascender, descender, capHeight } = metrics;
  return (-descender - ascender + capHeight) / 2 / unitsPerEm;
}

/**
 * The font's own line box. A Text in a box shorter than this is measured and drawn only as tall
 * as the box on iOS, which cuts its glyphs off at the bottom; giving it this height keeps them.
 */
export function lineBoxHeight({ fontFamily, fontSize = 14 }: TextStyle): number | undefined {
  const metrics = metricsOf(fontFamily);
  if (!metrics) return undefined;
  const { unitsPerEm, ascender, descender } = metrics;
  return Math.round(((ascender - descender) / unitsPerEm) * fontSize * 100) / 100;
}

/**
 * Centres a lone capital in any font. No lineHeight: one under the font's own box makes iOS skip
 * RN's centring offset. No letter-spacing: iOS adds it after the last letter too.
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
 * Centres lining digits like centredGlyphStyle (their tops sit within 0.15 pt of the cap height in
 * every display face), keeping tracking and making up for the space iOS adds after the last digit.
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
