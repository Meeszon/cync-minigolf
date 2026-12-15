import { outOfRound } from './route-state';

describe('outOfRound', () => {
  it('is out with no round joined or a wrong code', () => {
    expect(outOfRound('idle')).toBe(true);
    expect(outOfRound('wrongCode')).toBe(true);
  });

  it('stays while a round is joining, resuming, joined or unreachable', () => {
    expect(outOfRound('joining')).toBe(false);
    expect(outOfRound('resuming')).toBe(false);
    expect(outOfRound('joined')).toBe(false);
    expect(outOfRound('unreachable')).toBe(false);
  });
});
