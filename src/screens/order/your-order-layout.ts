/** Artboard points; `fromBottom` ones move along with the safe area. */
export const yourOrderLayout = {
  /** Under the header's buttons. */
  top: 32,
  gap: 12,
  fadeTop: 54,
  lineHeight: 96,
  picture: 80,
  linePadLeft: 8,
  linePadRight: 14,
  stepButton: 40,
  stepIcon: 16,
  countWidth: 30,
  moneyTop: 4,
  tileHeight: 64,
  noteInset: 6,
  fromBottom: {
    button: 40,
    tile: 108,
    note: 180,
    fadeGone: 164,
    fadeFull: 260,
    end: 246,
  },
  /** Room under the list for the line or the refusal over the tile. */
  noteRoom: 30,
  refusedRoom: 58,
  /** The button above the home bar, or above the edge without one. */
  buttonAboveBar: 6,
  buttonMin: 16,
} as const;
