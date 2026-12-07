import { cleanName } from './player-name';

describe('cleanName', () => {
  it('trims a typed name and keeps it to 12 characters', () => {
    expect(cleanName('  Alex  ')).toBe('Alex');
    expect(cleanName('Bartholomew the Great')).toBe('Bartholomew');
  });
});
