import { tableFrom } from './table-code';

describe('tableFrom', () => {
  it.each([
    ['12', 12],
    [' 7 ', 7],
    ['Table 12', 12],
    ['cyncminigolf://order?table=12', 12],
    ['https://example.com/v2/table/12?from=qr', 12],
    ['https://example.com/order?x=1&TABLE=3', 3],
  ])('reads %j as table %i', (data, table) => {
    expect(tableFrom(data)).toBe(table);
  });

  it.each(['', '0', '4821', 'table=4821', 'table', 'vegetable 5', 'https://example.com/12'])(
    'finds no table in %j',
    (data) => {
      expect(tableFrom(data)).toBeNull();
    },
  );
});
