import { orderRhythm } from './order-menu-layout';

/** Every vertical gap is one of Order's steps, or the type's own inside a block. */
export const orderSheetLayout = {
  /** Between a sheet's parts: the title, the chips, a box, the buttons. */
  gap: orderRhythm.near,
  /** The small line under a title: the type's. */
  lineGap: 6,
  /** The buttons at the foot, and what is said right over them. */
  buttonGap: orderRhythm.item,
  quietHeight: 44,
  /** The small line under a box. */
  noteGap: orderRhythm.item,
  /** The dark box with the lines and sums: its blocks `item` apart, the rows in one `rowGap`. */
  box: { padX: 18, padY: orderRhythm.near, gap: orderRhythm.item },
  rowGap: 6,
  /** Tall rows bring their own room; the box adds only this. */
  rowsPadY: 4,
  countWidth: 26,
  choiceHeight: 64,
  placeHeight: 72,
  choicePadLeft: 12,
  choicePadRight: 16,
  choiceGap: 12,
  circle: 40,
  tick: 24,
  tickIcon: 14,
  tickFade: 160,
  chipHeight: 58,
  chipRadius: 18,
  chipGap: 6,
  fieldHeight: 52,
  fieldGap: orderRhythm.item,
  savedInset: 6,
  /** From Bring it to closing to the scanner coming in. */
  scannerDelay: 220,
} as const;
