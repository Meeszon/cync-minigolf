import { sheetPartsLayout } from '@/components/sheet/sheet-layout';

import { orderRhythm } from './order-menu-layout';

export const orderSheetLayout = {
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
  scannerDelay: 220,
} as const;
