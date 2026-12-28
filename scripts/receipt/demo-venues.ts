import { deskCodeFrom, playersOfCode, venueOfCode } from '../../src/round/simulator/desk-code';
import { cssGradient } from '../../src/theme/css-gradient';
import { venueLooks, type VenueLook } from '../../src/venue/looks';
import type { VenueId } from '../../src/venue/types';

export const DEMO_VENUES: readonly VenueId[] = ['par', 'tapins', 'sandvalley'];

export const VENUE_CHOICES = DEMO_VENUES.map((id) => ({ id, name: venueLooks[id].name }));

export const PLAYER_CHOICES = [2, 3, 4, 5, 6];
export const DEFAULT_PLAYERS = 4;

const DAY_PASS: readonly VenueId[] = ['par'];
const COURSE_PICKER: readonly VenueId[] = ['par'];

interface MarkHeights {
  wide: number;
  other: number;
}

const RECEIPT_MARK: MarkHeights = { wide: 36, other: 45 };
const WIDE = 1.2;

export const demoVenue = (asked: unknown): VenueId =>
  DEMO_VENUES.find((venue) => venue === asked) ?? DEMO_VENUES[0];

export const demoPlayers = (asked: unknown): number =>
  PLAYER_CHOICES.find((players) => players === asked) ?? DEFAULT_PLAYERS;

export const demoVenueOfCode = (code: string): VenueId | null =>
  DEMO_VENUES.find((venue) => venue === venueOfCode(code)) ?? null;

function venueDigit(venue: VenueId): string {
  const digit = [...'123456789'].find((first) => venueOfCode(first) === venue);
  if (!digit) throw new Error(`No code digit for ${venue}`);
  return digit;
}

export interface ReceiptPick {
  venue: VenueId;
  players: number;
}

export function freshCode(
  { venue, players }: ReceiptPick,
  recent: readonly string[],
  random = Math.random,
): string {
  const codes = Array.from({ length: 100 }, (_, middle) =>
    deskCodeFrom(venueDigit(venue) + String(middle).padStart(2, '0')),
  ).filter((code) => playersOfCode(code) === players);
  let code: string;
  do code = codes[Math.floor(random() * codes.length)];
  while (recent.includes(code));
  return code;
}

const rounded = (value: number) => Math.round(value * 100) / 100;

const markShapes = (paths: VenueLook['mark']['paths']) =>
  paths
    .map((path) => `<path${path.evenOdd ? ' fill-rule="evenodd"' : ''} d="${path.d}"/>`)
    .join('');

const viewBox = ({ x, y, width, height }: VenueLook['mark']['box']) =>
  `${x} ${y} ${width} ${height}`;

function markSvg({ paths, box }: VenueLook['mark'], heights: MarkHeights, fill: string): string {
  const ratio = box.width / box.height;
  const height = ratio > WIDE ? heights.wide : heights.other;
  return `<svg width="${rounded(height * ratio)}" height="${height}" viewBox="${viewBox(box)}" fill="${fill}">${markShapes(paths)}</svg>`;
}

export function linkLook(venue: VenueId) {
  const { ground, ink, mark } = venueLooks[venue];
  return {
    ground: { image: cssGradient(ground), top: ground.colors[0], ink },
    mark: `<symbol id="mark" viewBox="${viewBox(mark.box)}">${markShapes(mark.paths)}</symbol>`,
    coursePicker: COURSE_PICKER.includes(venue),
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
