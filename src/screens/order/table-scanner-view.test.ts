import { t } from '@/copy';

import { scannerView } from './table-scanner-view';

const { scanner } = t().order;

describe('scannerView', () => {
  it('asks for the code until it finds one', () => {
    expect(scannerView({ kind: 'looking' })).toMatchObject({ line: scanner.looking, found: false });
  });

  it('says quietly when a code is no table', () => {
    expect(scannerView({ kind: 'notTable' })).toMatchObject({
      line: scanner.notTable,
      found: false,
    });
  });

  it('names the table it found', () => {
    expect(scannerView({ kind: 'found', table: 12 })).toMatchObject({
      found: true,
      table: 'Table 12',
    });
  });
});
