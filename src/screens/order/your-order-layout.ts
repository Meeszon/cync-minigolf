import { layout } from '@/theme/layout';

import { orderRhythm } from './order-menu-layout';
import { orderSheetLayout } from './order-sheets-layout';

const BUTTON = 40;
const TILES = BUTTON + layout.buttonHeight + orderRhythm.item;
const tile = {
  height: 66,
  circle: 34,
  icon: 18,
  padLeft: 14,
  padRight: 8,
  gap: 10,
  lineGap: 2,
  between: 8,
} as const;
const STACK_TOP = TILES + tile.height;
const REFUSAL = 58;

export const yourOrderLayout = {
  top: orderRhythm.section,
  room: { top: 1, end: 2 },
  gap: orderRhythm.item,
  fadeTop: 54,
  moneyTop: orderRhythm.near - orderRhythm.item,
  money: orderSheetLayout.box,
  tile,
  fromBottom: {
    button: BUTTON,
    tiles: TILES,
    note: STACK_TOP + orderRhythm.item,
    fadeGone: STACK_TOP - 8,
    fadeFull: STACK_TOP + 88,
    end: STACK_TOP + 74,
  },
  refusedRoom: REFUSAL + orderRhythm.item,
  buttonAboveBar: 6,
  buttonMin: 16,
} as const;
