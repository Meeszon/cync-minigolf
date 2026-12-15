import { fieldRankLabel, ordinal, parLabel } from './results-copy';

describe('Results words', () => {
  it('words the axis with a real minus', () => {
    expect([parLabel(-3), parLabel(0), parLabel(4)]).toEqual(['−3', 'Par', '+4']);
  });

  it('words places in the field', () => {
    expect([1, 2, 3, 4, 11, 21, 1284].map(fieldRankLabel)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '#4',
      '#11',
      '#21',
      '#1,284',
    ]);
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '23rd',
      '101st',
    ]);
  });
});
