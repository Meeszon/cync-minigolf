import { LOOKING, NOT_TABLE, scannerView } from './table-scanner-view';

describe('scannerView', () => {
  it('asks for the code until it finds one', () => {
    expect(scannerView({ kind: 'looking' })).toMatchObject({ line: LOOKING, found: false });
  });

  it('says quietly when a code is no table', () => {
    expect(scannerView({ kind: 'notTable' })).toMatchObject({
      line: 'That’s not a table code.',
      found: false,
    });
    expect(NOT_TABLE).not.toBe(LOOKING);
  });

  it('names the table it found', () => {
    expect(scannerView({ kind: 'found', table: 12 })).toMatchObject({
      found: true,
      table: 'Table 12',
    });
  });
});
