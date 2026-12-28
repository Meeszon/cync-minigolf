import { layout } from '@/theme/layout';

import { orderRhythm } from './order-menu-layout';
import { orderSheetLayout } from './order-sheets-layout';

const BUTTON = 40;
const TILE_HEIGHT = 64;
const TILE = BUTTON + layout.buttonHeight + orderRhythm.item;
const REFUSAL = 58;

export const yourOrderLayout = {
  top: orderRhythm.section,
  room: { top: 1, end: 2 },
  gap: orderRhythm.item,
  fadeTop: 54,
  moneyTop: orderRhythm.near - orderRhythm.item,
  money: orderSheetLayout.box,
  tileHeight: TILE_HEIGHT,
  tile: { gap: 8, padLeft: 16, padRight: 14 },
  halfTile: { height: 84, padY: 13, padLeft: 12, padRight: 10 },
  fromBottom: {
    button: BUTTON,
    tile: TILE,
    note: TILE + TILE_HEIGHT + orderRhythm.item,
    fadeGone: 164,
    fadeFull: 260,
    end: 246,
  },
  refusedRoom: REFUSAL + orderRhythm.item,
  buttonAboveBar: 6,
  buttonMin: 16,
} as const;
