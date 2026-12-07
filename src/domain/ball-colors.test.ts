import { colorsOf } from './ball-colors';

describe('colorsOf', () => {
  it('finds a ball’s colours by name, whatever the case', () => {
    expect(colorsOf('orange').print).toBe('#EE6A00');
    expect(colorsOf('Purple').print).toBe('#4B2496');
  });
});
