/** A sheet: the floating card over a scrim (the instruction video, later Save my round). */
export const sheetLayout = {
  inset: 10,
  radius: 36,
  padTop: 28,
  padX: 20,
  padBottom: 20,
  /** It starts this far below its own height. */
  hiddenExtra: 60,
  shadow: '0 18px 50px rgba(0,0,0,0.35)',
  /** A large heading (`SheetTitle size="large"`) and the line under it: widest, and their gap. */
  headingMaxWidth: 320,
  lineMaxWidth: 300,
  lineGap: 10,
  /** The instruction video's frame. */
  videoHeight: 220,
  videoRadius: 24,
} as const;
