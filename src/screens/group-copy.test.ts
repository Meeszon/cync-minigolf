import { groupRows } from '@/components/group/group-rows';
import type { Ball, Player } from '@/domain';

import { joinedTag, openSeatLabel, seatFieldLabel } from './group-copy';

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

describe('seat labels', () => {
  const rows = groupRows(balls, players({ blue: { claimed: true } }), 'blue');

  it('labels an open seat for VoiceOver', () => {
    expect(openSeatLabel(rows[1])).toBe('Red ball, name (left empty, this player is called Red)');
  });

  it('labels your own field and an open seat for VoiceOver', () => {
    expect(seatFieldLabel(rows[0])).toBe(
      'Blue ball, your name (left empty, this player is called Blue)',
    );
    expect(seatFieldLabel(rows[3])).toBe(openSeatLabel(rows[3]));
  });
});
