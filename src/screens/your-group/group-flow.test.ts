import type { Ball, Player } from '@/domain';

import {
  commitName,
  fieldValue,
  groupRows,
  joinedTag,
  nextEmptySeat,
  openSeatLabel,
  ROUND_NAMING,
  seatFieldLabel,
} from './group-flow';

const balls: Ball[] = [
  { id: 'blue', colorName: 'Blue' },
  { id: 'red', colorName: 'Red' },
  { id: 'pink', colorName: 'Pink' },
  { id: 'orange', colorName: 'Orange' },
];

function players(over: Record<string, Partial<Player>> = {}): Player[] {
  return balls.map((b) => ({
    ball: b.id,
    name: b.colorName,
    named: false,
    claimed: false,
    ...over[b.id],
  }));
}

describe('groupRows', () => {
  it('puts this phone’s ball first, then the others in group order', () => {
    const rows = groupRows(
      balls,
      players({
        pink: { claimed: true, named: true, name: 'Sam' },
        red: { claimed: true, named: true, name: 'Mike' },
      }),
      'pink',
    );
    expect(rows.map((r) => [r.ball, r.kind, r.name])).toEqual([
      ['pink', 'you', 'Sam'],
      ['blue', 'open', 'Blue'],
      ['red', 'joined', 'Mike'],
      ['orange', 'open', 'Orange'],
    ]);
    expect(rows[0].print).toBe('#E04FA0');
  });

  it('turns an open seat into a joined row when a friend claims it (live)', () => {
    const before = groupRows(balls, players({ blue: { claimed: true } }), 'blue');
    expect(before.find((r) => r.ball === 'red')?.kind).toBe('open');
    const after = groupRows(
      balls,
      players({ blue: { claimed: true }, red: { claimed: true, named: true, name: 'Kaitlyn' } }),
      'blue',
    );
    expect(after.find((r) => r.ball === 'red')).toMatchObject({ kind: 'joined', name: 'Kaitlyn' });
  });

  it('shows a named open seat’s name in its field, an unnamed one empty', () => {
    const rows = groupRows(balls, players({ red: { named: true, name: 'Tyler' } }), 'blue');
    expect(fieldValue(rows.find((r) => r.ball === 'red')!)).toBe('Tyler');
    expect(fieldValue(rows.find((r) => r.ball === 'pink')!)).toBe('');
    expect(openSeatLabel(rows[1])).toBe('Red ball, name (left empty, this player is called Red)');
  });
});

describe('joinedTag', () => {
  it('says Joining until a friend who has the ball types their name', () => {
    const rows = groupRows(
      balls,
      players({ blue: { claimed: true }, red: { claimed: true } }),
      'pink',
    );
    expect(joinedTag(rows.find((r) => r.ball === 'red')!)).toBe('Joining');
    const named = groupRows(
      balls,
      players({ red: { claimed: true, named: true, name: 'Mike' } }),
      'pink',
    );
    expect(joinedTag(named.find((r) => r.ball === 'red')!)).toBe('Joined');
  });
});

describe('naming an open seat', () => {
  const rows = groupRows(
    balls,
    players({
      blue: { claimed: true, named: true, name: 'Sam' },
      red: { claimed: true, named: true, name: 'Mike' },
      pink: { named: true, name: 'Jess' },
    }),
    'blue',
  );

  it('sends a new name, trimmed', () => {
    expect(commitName(' Tyler ', 'orange', rows)).toEqual({ type: 'send', name: 'Tyler' });
  });

  it('gives a cleared seat its color back', () => {
    expect(commitName('', 'pink', rows)).toEqual({ type: 'send', name: '' });
  });

  it('does nothing when nothing changed, or the seat is not open', () => {
    expect(commitName('Jess ', 'pink', rows)).toEqual({ type: 'keep' });
    expect(commitName('Bob', 'red', rows)).toEqual({ type: 'keep' });
    expect(commitName('Bob', 'blue', rows)).toEqual({ type: 'keep' });
  });

  it('allows a name another player has', () => {
    expect(commitName('Mike', 'orange', rows)).toEqual({ type: 'send', name: 'Mike' });
  });

  it('jumps to the next empty open seat on Return', () => {
    const open = groupRows(balls, players({ blue: { claimed: true } }), 'blue');
    expect(nextEmptySeat(open, 'red', {})).toBe('pink');
    expect(nextEmptySeat(open, 'red', { pink: 'Jo' })).toBe('orange');
    expect(nextEmptySeat(open, 'orange', {})).toBeNull();
    expect(nextEmptySeat(rows, 'pink', {})).toBe('orange');
  });
});

describe('naming during the round (Your group during the round)', () => {
  const rows = groupRows(
    balls,
    players({
      blue: { claimed: true, named: true, name: 'Sam' },
      red: { claimed: true, named: true, name: 'Mike' },
      pink: { named: true, name: 'Jess' },
    }),
    'blue',
  );

  it('lets this phone rename its own player', () => {
    expect(commitName(' Samantha ', 'blue', rows, ROUND_NAMING)).toEqual({
      type: 'send',
      name: 'Samantha',
    });
  });

  it('still leaves a friend’s name to their own phone', () => {
    expect(commitName('Bob', 'red', rows, ROUND_NAMING)).toEqual({ type: 'keep' });
  });

  it('keeps the old name when a field is left empty (the walkthrough’s rule mid-round)', () => {
    expect(commitName('  ', 'pink', rows, ROUND_NAMING)).toEqual({ type: 'keep' });
    expect(commitName('', 'blue', rows, ROUND_NAMING)).toEqual({ type: 'keep' });
  });

  it('names an open seat as before', () => {
    expect(commitName('Tyler', 'orange', rows, ROUND_NAMING)).toEqual({
      type: 'send',
      name: 'Tyler',
    });
  });

  it('counts your own empty field for Return, as the first row', () => {
    const open = groupRows(balls, players({ blue: { claimed: true } }), 'blue');
    expect(nextEmptySeat(open, 'blue', {}, ROUND_NAMING)).toBe('red');
    expect(nextEmptySeat(open, 'orange', { blue: '' }, ROUND_NAMING)).toBeNull();
  });

  it('labels your own field and an open seat for VoiceOver', () => {
    expect(seatFieldLabel(rows[0])).toBe(
      'Blue ball, your name (left empty, this player is called Blue)',
    );
    expect(seatFieldLabel(rows[3])).toBe(openSeatLabel(rows[3]));
  });
});
