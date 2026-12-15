import { t } from '@/copy';

export interface PlaceRow {
  place: 'hole' | 'table';
  title: string;
  line: string;
  /** Only says where the order goes; there is nothing to pick. */
  info?: boolean;
}

export function placeView(inRound: boolean, table: number | null) {
  const copy = t().order;
  const words = copy.place;
  const hole: PlaceRow = { place: 'hole', title: words.hole, line: words.followBall };
  const noTable: PlaceRow = { place: 'table', title: words.atTable, line: words.scan };
  const title = table === null ? '' : copy.table(table);
  if (inRound) {
    const tableRow: PlaceRow =
      table === null ? noTable : { place: 'table', title, line: words.rescan };
    return { title: words.bringTo, rows: [hole, tableRow], close: t().common.cancel };
  }
  const row: PlaceRow =
    table === null ? noTable : { place: 'table', title, line: words.here, info: true };
  return {
    title: words.yourTable,
    rows: [row],
    close: table === null ? t().common.cancel : copy.done,
  };
}
