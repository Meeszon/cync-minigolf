import { t } from '@/copy';
import type { OrderState } from '@/order/types';

import type { TileView } from './your-order-view';

export interface PlaceRow {
  place: 'hole' | 'table';
  title: string;
  line: string;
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

export function placeTile({ table, round }: Pick<OrderState, 'table' | 'round'>): TileView {
  const copy = t().order;
  const words = copy.place;
  const atHole = table === null && round !== null;
  const value = table !== null ? copy.table(table) : atHole ? words.yourGroup : words.notSet;
  return {
    label: words.bringTo,
    value,
    mark: { icon: atHole ? 'flag' : 'mapPin' },
    empty: table === null && !atHole,
    said: words.change(value),
  };
}
