import type { Player } from '@/domain';

import { namesToFill, seatToTake, stripScreen } from './strip-plan';

const player = (ball: string, overrides: Partial<Player> = {}): Player => ({
  ball,
  name: ball,
  named: false,
  claimed: false,
  ...overrides,
});

describe('the dev strip plan', () => {
  it('knows each screen by its path', () => {
    expect(stripScreen('/')).toBe('join');
    expect(stripScreen('/pick-ball')).toBe('pick');
    expect(stripScreen('/round')).toBe('round');
    expect(stripScreen('/group')).toBe('group');
    expect(stripScreen('/results')).toBe('results');
    expect(stripScreen('/return-balls')).toBe('returnBalls');
    expect(stripScreen('/dev/panel')).toBe('dev');
    expect(stripScreen('/somewhere')).toBe('other');
  });

  it('takes this phone’s ball, or the first open seat', () => {
    const players = [player('red', { claimed: true }), player('blue'), player('green')];
    expect(seatToTake(players, 'green')).toBe('green');
    expect(seatToTake(players, null)).toBe('blue');
    expect(seatToTake([player('red', { claimed: true })], null)).toBeNull();
  });

  it('fills in names nobody typed, without repeating one in use', () => {
    const players = [
      player('red', { named: true, name: 'Dev' }),
      player('blue'),
      player('green', { named: true, name: 'Sam' }),
      player('pink'),
    ];
    expect(namesToFill(players)).toEqual([
      { ball: 'blue', name: 'Alex' },
      { ball: 'pink', name: 'Robin' },
    ]);
  });
});
