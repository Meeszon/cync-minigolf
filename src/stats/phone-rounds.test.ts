import { gameState, type Round, type RoundEvent } from '@/domain';

import { keepRound, lastRound, phoneRoundOf } from './phone-rounds';
import type { PhoneRound } from './types';

const round: Round = {
  joinCode: '4821',
  course: {
    holes: [
      { number: 1, par: 2 },
      { number: 2, par: 3 },
    ],
  },
  balls: [
    { id: 'blue', colorName: 'Blue' },
    { id: 'red', colorName: 'Red' },
  ],
};

type Unsequenced = RoundEvent extends infer E
  ? E extends RoundEvent
    ? Omit<E, 'seq'>
    : never
  : never;

/** Blue: an ace then 3 (−1); Red: 4 then 3 (+2), only Red named. */
function events(finished: boolean): RoundEvent[] {
  const list: Unsequenced[] = [
    { type: 'playerNamed', ball: 'red', name: 'Sam' },
    { type: 'stroke', hole: 1, ball: 'blue' },
    { type: 'ballHoled', hole: 1, ball: 'blue' },
    ...Array.from({ length: 4 }, () => ({ type: 'stroke' as const, hole: 1, ball: 'red' })),
    { type: 'ballHoled', hole: 1, ball: 'red' },
    ...Array.from({ length: 3 }, () => ({ type: 'stroke' as const, hole: 2, ball: 'blue' })),
    { type: 'ballHoled', hole: 2, ball: 'blue' },
    ...Array.from({ length: 3 }, () => ({ type: 'stroke' as const, hole: 2, ball: 'red' })),
    ...(finished ? [{ type: 'ballHoled' as const, hole: 2, ball: 'red' }] : []),
  ];
  return list.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent);
}

const at = new Date(2026, 11, 14, 20, 0).getTime();
const HOUR = 60 * 60 * 1000;

function kept(finished = true, endedAt = at, claimedBall: string | null = 'blue') {
  const game = gameState(round, events(finished), { strokeCap: 9 });
  return phoneRoundOf({ round, game, claimedBall, venueId: 'cync', endedAt });
}

describe('phoneRoundOf', () => {
  it('is nothing until every ball has finished the last hole', () => {
    expect(kept(false)).toBeNull();
  });

  it('keeps names, colours, vs par, holes in one and which ball is yours', () => {
    expect(kept()).toEqual({
      id: 'cync:4821@' + at,
      venueId: 'cync',
      joinCode: '4821',
      endedAt: at,
      players: [
        { name: 'Blue', color: 'Blue', vsPar: -1, holesInOne: 1, you: true },
        { name: 'Sam', color: 'Red', vsPar: 2, holesInOne: 0 },
      ],
    });
  });

  it('keeps the course the round ended on, where the venue has several', () => {
    const onSlate = { ...round, course: { ...round.course, id: 'slate' } };
    const game = gameState(onSlate, events(true), { strokeCap: 9 });
    const phone = phoneRoundOf({
      round: onSlate,
      game,
      claimedBall: null,
      venueId: 'par',
      endedAt: at,
    });
    expect(phone?.courseId).toBe('slate');
    expect(kept()).not.toHaveProperty('courseId');
  });
});

describe('keepRound', () => {
  it('updates the same round in place, keeping when it ended', () => {
    const first = kept()!;
    const fixed = { ...first, endedAt: at + HOUR, players: [first.players[0]] };
    const rounds = keepRound([first], fixed, at + HOUR);
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toEqual({ ...fixed, id: first.id, endedAt: at });
  });

  it('adds the same join code as a new round a day later', () => {
    const first = kept()!;
    const next = kept(true, at + 24 * HOUR)!;
    expect(keepRound([first], next, next.endedAt)).toHaveLength(2);
  });

  it('forgets rounds older than the month', () => {
    const old = { ...kept()!, joinCode: '1111', endedAt: at - 40 * 24 * HOUR };
    expect(keepRound([old], kept()!, at)).toEqual([kept()]);
  });
});

describe('lastRound', () => {
  it('is the latest', () => {
    const a = { ...kept()!, id: 'a', endedAt: at } as PhoneRound;
    const b = { ...kept()!, id: 'b', endedAt: at + HOUR } as PhoneRound;
    expect(lastRound([b, a])?.id).toBe('b');
    expect(lastRound([])).toBeUndefined();
  });
});
