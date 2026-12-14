/** Artboard points; `nav` is measured up from the top of the nav. */
export const menuLayout = {
  belowHeader: 32,
  headerGone: 160,
  nav: { fadeGone: -42, fadeFull: 94, pill: 16, listEnd: 114 },
  status: { indent: 6, height: 59, lineGap: 4, tileGap: 12 },
  tile: { size: 64, top: 2, radius: 20, picture: 56, icon: 26 },
  badge: { size: 24, padX: 7, offset: -4 },
  segments: { above: 36, below: 18 },
  /**
   * The tabs stick `aboveTabs` under the header, with the content hidden from there to their
   * bottom; under them it eases back in over `fade`, a fade that grows in over the first `grows` of scroll.
   */
  sticky: { aboveTabs: 12, fade: 48, grows: 40 },
  pill: { padLeft: 8, padRight: 22, gap: 12, count: 40, countPad: 10 },
} as const;

/** The menu cards and the Your order lines are one card. */
export const itemCardLayout = {
  height: 104,
  radius: 24,
  gap: 12,
  pad: 12,
  picture: 88,
  /** The bottle stands this far into the bottom padding. */
  pictureSink: 4,
  detailGap: 2,
  priceGap: 4,
  wasGap: 8,
  stepper: { button: 40, count: 30, icon: 16 },
} as const;

export const ticketLayout = {
  above: 20,
  height: 96,
  radius: 20,
  stub: 76,
  notch: 8,
  tearGap: 8,
  hole: 1.5,
  cup: 41,
  cupLeft: 18,
  cupTop: 27,
  textLeft: 94,
  textRight: 56,
  lineGap: 4,
  mark: 28,
  markRight: 16,
  check: 16,
} as const;

export const menuColors = {
  line: 'rgba(255,255,255,0.75)',
  struck: 'rgba(255,255,255,0.65)',
  stepButton: 'rgba(255,255,255,0.14)',
  pillShadow: '0 8px 24px rgba(0,0,0,0.28)',
  ticketShadow: '0 8px 16px rgba(0,0,0,0.18)',
  ticketDash: '#9AA59E',
} as const;
