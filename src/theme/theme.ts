import type { TextStyle } from 'react-native';

import type { Venue, VenueColors } from '@/venue/types';

import { resolveFontFace } from './fonts/font-faces';
import type { LicensedFontAssets } from './fonts/licensed-fonts';
import {
  buttonShadow,
  fade,
  fixLayout,
  holeInOneColors,
  holeInOneLayout,
  layout,
  motion,
  radii,
  roundFade,
  roundLayout,
  scoresColors,
  scoresLayout,
  sharedColors,
  sheetLayout,
  spacing,
  toastShadow,
} from './tokens';
import { textVariants, type TextVariant, type TextVariantSpec } from './typography';

export interface Theme {
  venue: Venue;
  colors: typeof sharedColors & VenueColors;
  gradients: Venue['brand']['gradients'];
  text: Readonly<Record<TextVariant, TextStyle>>;
  spacing: typeof spacing;
  radii: typeof radii;
  layout: typeof layout;
  buttonShadow: string;
  toastShadow: string;
  fade: typeof fade;
  motion: typeof motion;
  round: typeof roundLayout;
  roundFade: typeof roundFade;
  scores: typeof scoresLayout;
  scoresColors: typeof scoresColors;
  sheet: typeof sheetLayout;
  fix: typeof fixLayout;
  holeInOne: typeof holeInOneLayout;
  holeInOneColors: typeof holeInOneColors;
}

function textStyle(venue: Venue, spec: TextVariantSpec, licensed: LicensedFontAssets): TextStyle {
  const typeface = venue.brand.type[spec.role];
  const { family } = resolveFontFace(typeface.faces[spec.weight], licensed);
  const tracking = spec.caps ? typeface.capsTracking : typeface.tracking;
  const own = typeface.fixedTracking ? undefined : spec.letterSpacing;
  return {
    fontFamily: family,
    fontSize: spec.size,
    lineHeight: spec.lineHeight,
    letterSpacing: own ?? Math.round(spec.size * tracking * 100) / 100,
    ...(spec.caps && { textTransform: 'uppercase' }),
  };
}

/** Builds the theme for a venue. Licensed fonts that are not linked fall back to their stand-ins. */
export function createTheme(venue: Venue, licensed: LicensedFontAssets): Theme {
  const text = Object.fromEntries(
    Object.entries(textVariants).map(([variant, spec]) => [
      variant,
      textStyle(venue, spec, licensed),
    ]),
  ) as Record<TextVariant, TextStyle>;

  return {
    venue,
    colors: { ...sharedColors, ...venue.brand.colors },
    gradients: venue.brand.gradients,
    text,
    spacing,
    radii,
    layout,
    buttonShadow,
    toastShadow,
    fade,
    motion,
    round: roundLayout,
    roundFade,
    scores: scoresLayout,
    scoresColors,
    sheet: sheetLayout,
    fix: fixLayout,
    holeInOne: holeInOneLayout,
    holeInOneColors,
  };
}

/** Every font file a venue uses, keyed by family name, ready for expo-font. */
export function venueFontAssets(
  venue: Venue,
  licensed: LicensedFontAssets,
): Record<string, number> {
  const assets: Record<string, number> = {};
  for (const typeface of Object.values(venue.brand.type)) {
    for (const face of Object.values(typeface.faces)) {
      const { family, asset } = resolveFontFace(face, licensed);
      assets[family] = asset;
    }
  }
  return assets;
}
