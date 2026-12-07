// Glyphs are drawn once per face, white on transparent; the shader tints them.

import { Skia, type SkFont, type SkImage, type SkTypeface } from '@shopify/react-native-skia';
import { Image } from 'react-native';

import { resolveBallFontFace, type ResolvedFontFace } from '@/theme/fonts/font-faces';
import { licensedFontAssets } from '@/theme/fonts/licensed-fonts';
import type { Venue } from '@/venue/types';

import { PRINT_PIXELS } from './print-layout';

/** One size fits every venue's display face: their digits all stand 273–309 px tall at 380. */
const GLYPH_PX = 380;
/** A glyph with wider ink is drawn smaller so it stays on the print. */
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

/** Whether loading the venue's glyph font has finished, either way. */
export function glyphFontSettled(venue: Venue): boolean {
  return glyphFont(venue).settled;
}

/**
 * The print image for a digit or initial, or null while the font loads (or failed). "0" is not a
 * glyph: a ball with no putts shows the venue's logo.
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
  const wide = font.measureText(text).width;
  if (wide > GLYPH_MAX_INK) font = Skia.Font(typeface, (GLYPH_PX * GLYPH_MAX_INK) / wide);

  const surface = Skia.Surface.Make(PRINT_PIXELS, PRINT_PIXELS);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('transparent'));
  const paint = Skia.Paint();
  paint.setColor(Skia.Color('white'));
  paint.setAntiAlias(true);
  // Centred on the advance horizontally (like CSS text-align), on the ink vertically.
  const width = font.getGlyphWidths(font.getGlyphIDs(text)).reduce((sum, w) => sum + w, 0);
  const ink = font.measureText(text);
  const x = PRINT_PIXELS / 2 - width / 2;
  const y = PRINT_PIXELS / 2 - (ink.y + ink.height / 2);
  canvas.drawText(text, x, y, paint, font);
  const image = surface.makeImageSnapshot();
  entry.images.set(text, image);
  return image;
}
