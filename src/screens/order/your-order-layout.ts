import { layout } from '@/theme/layout';
import { textVariants } from '@/theme/typography';

import { orderRhythm } from './order-menu-layout';
import { orderSheetLayout } from './order-sheets-layout';

const BUTTON = 40;
const TILE_HEIGHT = 64;
const TILE = BUTTON + layout.buttonHeight + orderRhythm.item;
const NOTE_LINE = textVariants.couponLine.lineHeight;
const REFUSAL = 58;

/** Artboard points; `fromBottom` ones move along with the safe area. */
export const yourOrderLayout = {
  /** Under the header's buttons. */
  top: orderRhythm.section,
  gap: orderRhythm.item,
  fadeTop: 54,
  /** On top of the lines' gap, so the sums stand a near step under them. */
  moneyTop: orderRhythm.near - orderRhythm.item,
  /** The sums sit in the sheets' box. */
  money: orderSheetLayout.box,
  tileHeight: TILE_HEIGHT,
  noteInset: 6,
  fromBottom: {
    button: BUTTON,
    tile: TILE,
    note: TILE + TILE_HEIGHT + orderRhythm.item,
    fadeGone: 164,
    fadeFull: 260,
    end: 246,
  },
  /** Room under the list for the one-line note or the two-line refusal over the tile, and the step. */
  noteRoom: NOTE_LINE + orderRhythm.item,
  refusedRoom: REFUSAL + orderRhythm.item,
  /** The button above the home bar, or above the edge without one. */
  buttonAboveBar: 6,
  buttonMin: 16,
} as const;
