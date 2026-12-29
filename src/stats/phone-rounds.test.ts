import { gameState, type Round, type RoundEvent } from '@/domain';

import { keepRound, lastRound, phoneRoundOf } from './phone-rounds';
import type { PhoneRound } from './types';

const round: Round = {
  id: 'round-1',
  joinCode: '4821',
  venue: 'cync',
  dayPass: false,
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

function kept(finished = true, endedAt = at, claimedBall: string | null = 'blue', id = round.id) {
  const game = gameState(round, events(finished), { strokeCap: 9 });
  return phoneRoundOf({ round: { ...round, id }, game, claimedBall, venueId: 'cync', endedAt });
}

describe('phoneRoundOf', () => {
  it('is nothing until every ball has finished the last hole', () => {
    expect(kept(false)).toBeNull();
  });

  it('leaves out a round the desk ended before the last hole', () => {
    const early = [...events(true).slice(0, 3), { type: 'roundEnded', seq: 4 } as RoundEvent];
    const game = gameState(round, early, { strokeCap: 9 });
    expect(game.status).toBe('ended');
    const phone = phoneRoundOf({
      round,
      game,
      claimedBall: 'blue',
      venueId: 'cync',
      endedAt: at,
    });
    expect(phone).toBeNull();
  });

  it('keeps names, colours, vs par, holes in one and which ball is yours', () => {
    expect(kept()).toEqual({
      id: 'cync:round-1',
      venueId: 'cync',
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

  it('keeps a day pass’s rounds apart, on the same join code', () => {
    const first = kept()!;
    const next = kept(true, at + HOUR, 'blue', 'round-2')!;
    expect(keepRound([first], next, next.endedAt)).toHaveLength(2);
  });

  it('forgets rounds older than the month', () => {
    const old = { ...kept()!, id: 'cync:old', endedAt: at - 40 * 24 * HOUR };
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
