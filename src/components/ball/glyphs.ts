import { Skia, type SkFont, type SkImage, type SkTypeface } from '@shopify/react-native-skia';
import { assetUri } from '@/components/asset-uri';
import { resolveBallFontFace, type ResolvedFontFace } from '@/theme/fonts/font-faces';
import { licensedFontAssets } from '@/theme/fonts/licensed-fonts';
import type { Venue } from '@/venue/types';

import { PRINT_PIXELS } from './print-layout';

const GLYPH_PX = 380;
const GLYPH_MAX_INK = 0.9 * PRINT_PIXELS;

interface GlyphFont {
  typeface: SkTypeface | null;
  font: SkFont | null;
  loading: Promise<SkTypeface | null>;
  settled: boolean;
  images: Map<string, SkImage>;
}

const fonts = new Map<string, GlyphFont>();

function glyphFace(venue: Venue): ResolvedFontFace {
  const figures = venue.brand.type.figures;
  return resolveBallFontFace(figures.ballFace ?? figures.faces[700], licensedFontAssets);
}

function glyphFont(venue: Venue): GlyphFont {
  const { family, asset } = glyphFace(venue);
  let entry = fonts.get(family);
  if (!entry) {
    const uri = assetUri(asset);
    const created: GlyphFont = {
      typeface: null,
      font: null,
      settled: false,
      images: new Map(),
      loading: Promise.resolve(null),
    };
    created.loading = (
      uri
        ? Skia.Data.fromURI(uri).then((data) => {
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

export function loadGlyphFont(venue: Venue): Promise<SkTypeface | null> {
  return glyphFont(venue).loading;
}

export function glyphFontSettled(venue: Venue): boolean {
  return glyphFont(venue).settled;
}

const MISSING_GLYPH = 0;

export function glyphPrint(venue: Venue, text: string): SkImage | null {
  if (text === '' || text === '0') return null;
  const entry = glyphFont(venue);
  const { typeface } = entry;
  if (!typeface) return null;
  const cached = entry.images.get(text);
  if (cached) return cached;
  entry.font ??= Skia.Font(typeface, GLYPH_PX);
  let font = entry.font;
  if (font.getGlyphIDs(text).includes(MISSING_GLYPH)) return null;
  const wide = font.measureText(text).width;
  if (wide > GLYPH_MAX_INK) font = Skia.Font(typeface, (GLYPH_PX * GLYPH_MAX_INK) / wide);

  const surface = Skia.Surface.Make(PRINT_PIXELS, PRINT_PIXELS);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('transparent'));
  const paint = Skia.Paint();
  paint.setColor(Skia.Color('white'));
  paint.setAntiAlias(true);
  const width = font.getGlyphWidths(font.getGlyphIDs(text)).reduce((sum, w) => sum + w, 0);
  const ink = font.measureText(text);
  const x = PRINT_PIXELS / 2 - width / 2;
  const y = PRINT_PIXELS / 2 - (ink.y + ink.height / 2);
  canvas.drawText(text, x, y, paint, font);
  const image = surface.makeImageSnapshot();
  entry.images.set(text, image);
  return image;
}
