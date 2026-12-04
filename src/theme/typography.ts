import type { FontWeight, TextRole } from '@/venue/types';

export interface TextVariantSpec {
  role: TextRole;
  weight: FontWeight;
  size: number;
  lineHeight: number;
  caps?: boolean;
}

// The type scale, from recurring styles in the App walkthrough (in CYNC's fonts).
export const textVariants = {
  /** Screen headings, e.g. "Pick your ball": Unbounded 700, 32/36. */
  title: { role: 'display', weight: 700, size: 32, lineHeight: 36 },
  /** The primary button: Unbounded 400, 18/22. */
  button: { role: 'label', weight: 400, size: 18, lineHeight: 22 },
  /** Subtitles and running text: Lexend 400, 16/22. */
  body: { role: 'body', weight: 400, size: 16, lineHeight: 22 },
  /** Toasts and secondary text: Lexend 400, 14/20. */
  bodySmall: { role: 'body', weight: 400, size: 14, lineHeight: 20 },
  /** Small uppercase labels: Unbounded 700, 12px, 0.06em. */
  caps: { role: 'label', weight: 700, size: 12, lineHeight: 16, caps: true },
  /** A player's initial on a ball dot: Unbounded 700, 12/12. */
  initial: { role: 'display', weight: 700, size: 12, lineHeight: 12 },
} as const satisfies Record<string, TextVariantSpec>;

export type TextVariant = keyof typeof textVariants;
