import { cleanName, initialOf } from './player-name';

describe('cleanName', () => {
  it('trims a typed name and keeps it to 12 characters', () => {
    expect(cleanName('  Alex  ')).toBe('Alex');
    expect(cleanName('Bartholomew the Great')).toBe('Bartholomew');
  });
});

describe('initialOf', () => {
  it('is the first letter, upper case, or empty for no name', () => {
    expect(initialOf(' mike')).toBe('M');
    expect(initialOf('')).toBe('');
  });
});
