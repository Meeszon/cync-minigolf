import { englishRules, pluralsOf } from './plural';

const { plural, ordinal } = pluralsOf(englishRules);
const nth = (n: number) => ordinal(n, { one: '#st', two: '#nd', few: '#rd', other: '#th' });

describe('English plurals', () => {
  it('picks one or other, and writes the number in', () => {
    const strokes = (n: number) => plural(n, { one: '# stroke', other: '# strokes' });
    expect([0, 1, 2, 1284].map(strokes)).toEqual([
      '0 strokes',
      '1 stroke',
      '2 strokes',
      '1,284 strokes',
    ]);
  });

  it('words ordinals, the teens with th', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(nth)).toEqual([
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
      '111th',
    ]);
  });
});
