import type { BallId, GameState, Round } from '@/domain';
import { headlineOf, resultsPlayers } from '@/screens/results/results-view';
import type { Venue, VenueId } from '@/venue/types';

export const CARD_NAMES = ['Totals', 'Every hole', 'With photo'] as const;
export type CardIndex = 0 | 1 | 2;

export const SHARE_COPY = {
  title: 'Share',
  close: 'Close',
  save: 'Save to Photos',
  saved: 'Saved to Photos',
  send: 'Send to group',
  addPhoto: 'Add a photo',
  everyHole: 'Every hole',
  pickerMessage: 'Add a photo to your scorecard',
  takePhoto: 'Take photo',
  choosePhoto: 'Choose from library',
  cancel: 'Cancel',
  changePhoto: 'Change the photo',
  savedToast: 'Saved to Photos',
  noPhotosAccess: 'Allow Photos in Settings to save the card',
  noCameraAccess: 'Allow the camera in Settings to take a photo',
  failed: 'That didn’t work. Try again.',
} as const;

const BRAND_LABEL: Record<VenueId, string> = {
  cync: 'CYNC MINIGOLF',
  par: 'MINIGOLF',
  tapins: 'TAP INS',
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface ShareCell {
  /** `null`: no strokes on the hole. */
  strokes: number | null;
  holeInOne: boolean;
}

export interface ShareRow {
  ball: BallId;
  place: number;
  name: string;
  fill: string;
  total: number;
  winner: boolean;
  you: boolean;
  cells: ShareCell[];
}

export interface ShareTable {
  /** Course hole numbers in this table. */
  holes: number[];
  /** Index of the first hole in `cells`. */
  from: number;
  /** The last table ends in the round's total ("Tot"), the others in their own sum ("Out"). */
  last: boolean;
  big: boolean;
}

export interface ShareView {
  headline: string;
  headlineSize: 'large' | 'medium' | 'small';
  brand: string;
  date: string;
  holes: number;
  totalsLine: string;
  photoLine: string;
  rows: ShareRow[];
  tables: ShareTable[];
  /** Sent with the totals and the photo card; the grid goes alone. */
  text: string;
}

export function shareDate(d: Date): string {
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function sizeOf(headline: string): ShareView['headlineSize'] {
  if (headline.length > 12) return 'small';
  return headline.length > 8 ? 'medium' : 'large';
}

function tablesFor(holes: number): ShareTable[] {
  const range = (from: number, len: number) => Array.from({ length: len }, (_, i) => from + i + 1);
  if (holes <= 9) return [{ holes: range(0, holes), from: 0, last: true, big: true }];
  return [
    { holes: range(0, 9), from: 0, last: false, big: false },
    { holes: range(9, holes - 9), from: 9, last: true, big: false },
  ];
}

export function rowSum(row: ShareRow, table: ShareTable): number {
  if (table.last) return row.total;
  return row.cells
    .slice(table.from, table.from + table.holes.length)
    .reduce((sum, c) => sum + (c.strokes ?? 0), 0);
}

export function shareView(
  game: GameState,
  round: Round,
  you: BallId | null,
  venue: Venue,
  now: Date,
): ShareView {
  const players = resultsPlayers(game, round, you);
  const headline = headlineOf(players);
  const holes = round.course.holes.length;
  // OPEN: Share card date.
  const date = shareDate(now);
  const rows = players.map((p): ShareRow => {
    const score = game.scores.find((s) => s.ball === p.ball);
    return {
      ball: p.ball,
      place: p.place,
      name: p.name,
      fill: p.fill,
      total: p.total,
      // OPEN: Ties on the share cards.
      winner: p.place === 1,
      you: p.you,
      cells: round.course.holes.map((_, i) => {
        const h = score?.holes[i];
        return { strokes: h && h.strokes > 0 ? h.strokes : null, holeInOne: h?.holeInOne ?? false };
      }),
    };
  });
  const list = rows.map((r) => `${r.place}. ${r.name} ${r.total}`).join('\n');
  return {
    headline,
    headlineSize: sizeOf(headline),
    brand: BRAND_LABEL[venue.id],
    date,
    holes,
    totalsLine: `${holes} holes · ${rows.length} players`,
    photoLine: `${date} · ${holes} holes`,
    rows,
    tables: tablesFor(holes),
    text: `\u{1F3C6} ${headline} (${venue.brand.appName}, ${holes} holes)\n${list}`,
  };
}

export function cardSaid(index: CardIndex): string {
  return `${CARD_NAMES[index]}, ${index + 1} of ${CARD_NAMES.length}`;
}
