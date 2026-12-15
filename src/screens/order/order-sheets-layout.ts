import { sheetPartsLayout } from '@/components/sheet/sheet-layout';

import { orderRhythm } from './order-menu-layout';

/** Every vertical gap is one of Order's steps, or the type's own inside a block. */
export const orderSheetLayout = {
  /** The dark box with the lines and sums: its blocks `item` apart, the rows in one `rowGap`. */
  box: sheetPartsLayout.box,
  rowGap: 6,
  countWidth: 26,
  choiceHeight: 64,
  placeHeight: 72,
  chipHeight: 58,
  chipRadius: 18,
  chipGap: 6,
  fieldHeight: 52,
  fieldGap: orderRhythm.item,
  savedInset: 6,
  /** From Bring it to closing to the scanner coming in. */
  scannerDelay: 220,
} as const;
