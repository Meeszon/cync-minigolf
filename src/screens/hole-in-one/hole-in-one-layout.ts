// Artboard points; tops are measured under the safe area, bottoms above it.
export const holeInOneLayout = {
  titleTop: 123,
  titleMargin: 12,
  couponCentre: 283,
  subTop: 405,
  subInset: 40,
  buttonHeight: 60,
  secondaryHeight: 48,
  buttonGap: 12,
  secondaryBottom: 16,
  /** Seconds after the coupon has landed. */
  primaryDelay: 0.06,
  secondaryDelay: 0.12,
  laterTitleAbove: 50,
  lineGap: 8,
  coupon: {
    width: 290,
    height: 150,
    radius: 18,
    stub: 80,
    notch: 10,
    tearGap: 10,
    hole: 1.6,
    iconX: 37,
    iconScale: 0.3,
    textLeft: 100,
    textRight: 16,
    prizeGap: 8,
    useGap: 6,
    shadow: '0 8px 11px rgba(0,0,0,0.16)',
    sheenWidth: 60,
    sheenFrom: -80,
    sheenSkew: '-20deg',
  },
} as const;

// The same in every venue. OPEN: Hole in one colours per venue.
export const holeInOneColors = {
  dim: 'rgb(7,22,12)',
  paper: '#FFFFFF',
  onDim: '#FFFFFF',
  onDimSoft: 'rgba(255,255,255,0.85)',
  ink: '#16201A',
  muted: '#5C6B61',
  sheen: 'rgba(110,176,245,0.35)',
} as const;

/** The tear line's holes: on the seam between the two notches, evenly spaced, a gap clear of each notch. */
export function tearHoles(height: number, notch: number, gap: number): number[] {
  const count = Math.floor((height - 2 * notch) / gap) - 1;
  const first = (height - (count - 1) * gap) / 2;
  return Array.from({ length: count }, (_, i) => first + i * gap);
}
