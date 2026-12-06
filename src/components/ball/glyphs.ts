// The putt count or initial printed on a ball on the In round dial (the walkthrough's glyphArt):
// the glyph at 380 px on the 512 px print square, centred on its advance (CSS text-align: center)
// and on its ink's height. It is set in the venue's display font: its `ballFace`, or else its 700
// face (Unbounded 800 for CYNC and PAR, as the walkthrough draws it; New Kansas Bold for Tap Ins,
// or its Fraunces stand-in when the licensed file is not linked). The walkthrough's canvas print
// kept Unbounded for every venue, as its Tap Ins font swap did not reach the canvas; the venue's
// own font was decided on 2026-12-05 (see DECISIONS).
//
// Measured at 380 px, the digits of all three faces stand 273 to 309 px tall, and Unbounded's are
// the widest, so one size fits all. A glyph whose ink is wider than GLYPH_MAX_INK (Unbounded's W)
// is drawn smaller so it stays on the print.
//
// One font per face, loaded once and kept, with its own drawn glyphs, so switching venues (dev
// panel) only loads a face the first time. Each glyph is drawn once, white on transparent: the
// shader tints it with the ball's colour.

import { Skia, type SkFont, type SkImage, type SkTypeface } from '@shopify/react-native-skia';
import { Image } from 'react-native';

import { resolveBallFontFace, type ResolvedFontFace } from '@/theme/fonts/font-faces';
import { licensedFontAssets } from '@/theme/fonts/licensed-fonts';
import type { Venue } from '@/venue/types';

import { PRINT_PIXELS } from './print-layout';

/** The glyph's size on the print square. */
const GLYPH_PX = 380;
/** The widest a glyph's ink may be on the print square; a wider one is drawn smaller. */
const GLYPH_MAX_INK = 0.9 * PRINT_PIXELS;

interface GlyphFont {
  typeface: SkTypeface | null;
  font: SkFont | null;
  loading: Promise<SkTypeface | null>;
  /** Loading has finished, either way. */
  settled: boolean;
  images: Map<string, SkImage>;
}

/** By font family (the resolved face's name). */
const fonts = new Map<string, GlyphFont>();

/** The face a venue's ball glyphs are drawn in. */
export function glyphFace(venue: Venue): ResolvedFontFace {
  const display = venue.brand.type.display;
  return resolveBallFontFace(display.ballFace ?? display.faces[700], licensedFontAssets);
}

function glyphFont(venue: Venue): GlyphFont {
  const { family, asset } = glyphFace(venue);
  let entry = fonts.get(family);
  if (!entry) {
    const source = Image.resolveAssetSource(asset);
    const created: GlyphFont = {
      typeface: null,
      font: null,
      settled: false,
      images: new Map(),
      loading: Promise.resolve(null),
    };
    created.loading = (
      source
        ? Skia.Data.fromURI(source.uri).then((data) => {
            created.typeface = Skia.Typeface.MakeFreeTypeFaceFromData(data);
            return created.typeface;
          })
        : Promise.resolve(null)
    )
      .catch(() => null)
      .finally(() => {
        created.settled = true;
      });
    fonts.set(family, created);
    entry = created;
  }
  return entry;
}

/**
 * Loads the venue's glyph font. Resolves to null if it cannot (the balls then show logos).
 * Loading the same face again returns the same promise.
 */
export function loadGlyphFont(venue: Venue): Promise<SkTypeface | null> {
  return glyphFont(venue).loading;
}

/** Whether the venue's glyph font is ready. */
export function glyphsReady(venue: Venue): boolean {
  return glyphFont(venue).typeface !== null;
}

/** Whether loading the venue's glyph font has finished, either way. */
export function glyphFontSettled(venue: Venue): boolean {
  return glyphFont(venue).settled;
}

/**
 * The print image for a glyph (a digit or an initial) in the venue's display font, or null while
 * the font loads (or if it failed). "0" is not a glyph: a ball with no putts shows the venue's
 * logo (the walkthrough's glyphArt).
 */
export function glyphPrint(venue: Venue, text: string): SkImage | null {
  if (text === '' || text === '0') return null;
  const entry = glyphFont(venue);
  const { typeface } = entry;
  if (!typeface) return null;
  const cached = entry.images.get(text);
  if (cached) return cached;
  entry.font ??= Skia.Font(typeface, GLYPH_PX);
  let font = entry.font;
  // A very wide glyph is drawn smaller, so its ink stays on the print.
  const wide = font.measureText(text).width;
  if (wide > GLYPH_MAX_INK) font = Skia.Font(typeface, (GLYPH_PX * GLYPH_MAX_INK) / wide);

  const surface = Skia.Surface.Make(PRINT_PIXELS, PRINT_PIXELS);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('transparent'));
  const paint = Skia.Paint();
  paint.setColor(Skia.Color('white'));
  paint.setAntiAlias(true);
  // The advance (CSS text-align: center), not the ink.
  const width = font.getGlyphWidths(font.getGlyphIDs(text)).reduce((sum, w) => sum + w, 0);
  const ink = font.measureText(text);
  const x = PRINT_PIXELS / 2 - width / 2;
  // Centred on its ink: the baseline sits half the ink's height below the middle.
  const y = PRINT_PIXELS / 2 - (ink.y + ink.height / 2);
  canvas.drawText(text, x, y, paint, font);
  const image = surface.makeImageSnapshot();
  entry.images.set(text, image);
  return image;
}
