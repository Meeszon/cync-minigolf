import { spacing } from '@/theme/layout';

export const sheetLayout = {
  inset: 10,
  radius: 36,
  /** The card is at most the screen less this. */
  screenLeft: 80,
  padTop: 28,
  padX: 20,
  padBottom: 20,
  /** Hidden this far below its own height. */
  hiddenExtra: 60,
  shadow: '0 18px 50px rgba(0,0,0,0.35)',
  headingMaxWidth: 320,
  lineMaxWidth: 300,
  lineGap: 10,
  videoHeight: 220,
  videoRadius: 24,
  stepResize: 300,
} as const;

/** A sheet's parts (`sheet-parts.tsx`, `ChoiceRow`); each vertical gap is one of the app's steps. */
export const sheetPartsLayout = {
  /** Between a sheet's parts: the title, a box, the buttons. */
  gap: spacing.lg,
  /** The small line under a title: the type's. */
  lineGap: 6,
  /** The buttons at the foot, and what is said right over them. */
  buttonGap: spacing.sm,
  quietHeight: 44,
  /** The small line under a box. */
  noteGap: spacing.sm,
  /** The dark box with the lines and sums. */
  box: { padX: 18, padY: spacing.lg, gap: spacing.sm },
  /** Tall rows bring their own room; the box adds only this. */
  rowsPadY: 4,
  choice: { padLeft: 12, padRight: 16, gap: 12, circle: 40, tick: 24, tickIcon: 14, tickFade: 160 },
} as const;
