import { t } from '@/copy';

export type ScannerFind =
  { kind: 'looking' } | { kind: 'notTable' } | { kind: 'found'; table: number };

export function scannerView(find: ScannerFind) {
  const copy = t().order;
  const found = find.kind === 'found';
  return {
    line: find.kind === 'notTable' ? copy.scanner.notTable : copy.scanner.looking,
    found,
    table: found ? copy.table(find.table) : '',
  };
}
