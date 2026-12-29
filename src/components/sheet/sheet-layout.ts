import { spacing } from '@/theme/layout';

export const sheetLayout = {
  inset: 10,
  radius: 36,
  screenLeft: 80,
  padTop: 28,
  padX: 20,
  padBottom: 20,
  hiddenExtra: 60,
  shadow: '0 18px 50px rgba(0,0,0,0.35)',
  headingMaxWidth: 320,
  lineMaxWidth: 300,
  lineGap: 10,
  videoHeight: 220,
  videoRadius: 24,
  stepResize: 300,
  drag: {
    slop: 10,
    give: 24,
    distance: 0.4,
    flick: 600,
    still: 100,
    back: { duration: 400, dampingRatio: 0.8 },
    away: { duration: 300, dampingRatio: 1, overshootClamping: true },
  },
} as const;

export const sheetPartsLayout = {
  gap: spacing.lg,
  lineGap: 6,
  buttonGap: spacing.sm,
  quietHeight: 44,
  noteGap: spacing.sm,
  box: { padX: 18, padY: spacing.lg, gap: spacing.sm },
  rowsPadY: 4,
  scrollFade: 24,
  choice: { padLeft: 12, padRight: 16, padY: 8, gap: 12, tick: 24, tickIcon: 14, tickFade: 160 },
} as const;
