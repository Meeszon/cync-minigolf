export interface PlaceRow {
  place: 'hole' | 'table';
  title: string;
  line: string;
  /** Only says where the order goes; there is nothing to pick. */
  info?: boolean;
}

const HOLE: PlaceRow = {
  place: 'hole',
  title: 'Where you’re playing',
  line: 'We follow your ball, hole by hole',
};
const NO_TABLE: PlaceRow = {
  place: 'table',
  title: 'At a table',
  line: 'Scan the code on your table',
};

export function placeView(inRound: boolean, table: number | null) {
  const title = table === null ? '' : `Table ${table}`;
  if (inRound) {
    const tableRow: PlaceRow =
      table === null ? NO_TABLE : { place: 'table', title, line: 'Scan again to change table' };
    return { title: 'Bring it to', rows: [HOLE, tableRow], close: 'Cancel' };
  }
  const row: PlaceRow =
    table === null
      ? NO_TABLE
      : { place: 'table', title, line: 'We bring your order to this table', info: true };
  return { title: 'Your table', rows: [row], close: table === null ? 'Cancel' : 'Done' };
}
