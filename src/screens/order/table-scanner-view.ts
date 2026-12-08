export type ScannerFind =
  { kind: 'looking' } | { kind: 'notTable' } | { kind: 'found'; table: number };

export const LOOKING = 'Point at the code on your table.';
export const NOT_TABLE = 'That’s not a table code.';

export function scannerView(find: ScannerFind) {
  const found = find.kind === 'found';
  return {
    line: find.kind === 'notTable' ? NOT_TABLE : LOOKING,
    found,
    table: found ? `Table ${find.table}` : '',
  };
}
