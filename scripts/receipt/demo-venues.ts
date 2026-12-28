import { deskCodeFrom, venueOfCode } from '../../src/round/simulator/desk-code';
import { cssGradient } from '../../src/theme/css-gradient';
import { venueLooks, type VenueLook } from '../../src/venue/looks';
import type { VenueId } from '../../src/venue/types';

export const DEMO_VENUES: readonly VenueId[] = ['par', 'tapins', 'sandvalley'];

export const VENUE_CHOICES = DEMO_VENUES.map((id) => ({ id, name: venueLooks[id].name }));

const DAY_PASS: readonly VenueId[] = ['par'];

interface MarkHeights {
  wide: number;
  other: number;
}

const LINK_MARK: MarkHeights = { wide: 68.16, other: 85.2 };
const RECEIPT_MARK: MarkHeights = { wide: 36, other: 45 };
const WIDE = 1.2;

export const demoVenue = (asked: unknown): VenueId =>
  DEMO_VENUES.find((venue) => venue === asked) ?? DEMO_VENUES[0];

export const demoVenueOfCode = (code: string): VenueId | null =>
  DEMO_VENUES.find((venue) => venue === venueOfCode(code)) ?? null;

function venueDigit(venue: VenueId): string {
  const digit = [...'123456789'].find((first) => venueOfCode(first) === venue);
  if (!digit) throw new Error(`No code digit for ${venue}`);
  return digit;
}

export function freshCode(venue: VenueId, last: string | null, random = Math.random): string {
  const digit = () => String(Math.floor(random() * 10));
  let code: string;
  do code = deskCodeFrom(venueDigit(venue) + digit() + digit());
  while (code === last);
  return code;
}

const rounded = (value: number) => Math.round(value * 100) / 100;

function markSvg({ paths, box }: VenueLook['mark'], heights: MarkHeights, fill: string): string {
  const ratio = box.width / box.height;
  const height = ratio > WIDE ? heights.wide : heights.other;
  const shapes = paths
    .map((path) => `<path${path.evenOdd ? ' fill-rule="evenodd"' : ''} d="${path.d}"/>`)
    .join('');
  return `<svg width="${rounded(height * ratio)}" height="${height}" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" fill="${fill}">${shapes}</svg>`;
}

export function linkLook(venue: VenueId) {
  const { ground, ink, mark } = venueLooks[venue];
  return {
    ground: { image: cssGradient(ground), top: ground.colors[0], ink },
    mark: markSvg(mark, LINK_MARK, '#FFFFFF'),
  };
}

const WORDMARKS: readonly VenueId[] = ['par'];

export function receiptLook(venue: VenueId) {
  const { name, mark, ground } = venueLooks[venue];
  return {
    ground: cssGradient(ground),
    name: WORDMARKS.includes(venue) ? null : name,
    dayPass: DAY_PASS.includes(venue),
    mark: markSvg(mark, RECEIPT_MARK, 'currentColor'),
  };
}
