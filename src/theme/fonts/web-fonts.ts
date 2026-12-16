import type { TextStyle } from 'react-native';

import type { FontWeight, Typeface, Venue } from '@/venue/types';

/** Native draws only bundled font files, so a venue's web font kit never loads there. */
export function loadWebFonts(_venue: Venue): Promise<boolean> {
  return Promise.resolve(false);
}

export function webFontStyle(
  _typeface: Typeface,
  _weight: FontWeight,
  _fallback: string,
): TextStyle | undefined {
  return undefined;
}
