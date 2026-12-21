import { gameState, type BallId, type GameState, type Round, type RoundEvent } from '@/domain';
import { roundView } from '../round-view';

import {
  couponBadge,
  emptyMoments,
  finishedAtOnce,
  firstUnseen,
  heldHoleInOne,
  holdTurn,
  momentContent,
  momentKind,
  moments,
  momentsBusy,
  missedPlays,
  unseenHolesInOne,
} from './hole-in-one-view';

const round: Round = {
  id: 'round-1',
  joinCode: '1234',
  venue: 'cync',
  dayPass: false,
  course: {
    holes: [
      { number: 1, par: 2 },
      { number: 2, par: 3 },
    ],
  },
  balls: [
    { id: 'A', colorName: 'Blue' },
    { id: 'B', colorName: 'Red' },
    { id: 'C', colorName: 'Green' },
  ],
};

type Step = Omit<RoundEvent, 'seq'> | Step[];
function play(steps: Step[]): GameState {
  const flat = (s: Step): Omit<RoundEvent, 'seq'>[] => (Array.isArray(s) ? s.flatMap(flat) : [s]);
  const events = steps.flatMap(flat).map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent);
  return gameState(round, events, { strokeCap: 9 });
}
const tee = (hole: number, ball: BallId) => ({ type: 'ballAtTee', hole, ball }) as const;
const stroke = (hole: number, ball: BallId) => ({ type: 'stroke', hole, ball }) as const;
const holed = (hole: number, ball: BallId) => ({ type: 'ballHoled', hole, ball }) as const;
const named = (ball: BallId, name: string) => ({ type: 'playerNamed', ball, name }) as const;
const allAtTee = (hole: number) => round.balls.map((b) => tee(hole, b.id));
const holeOut = (hole: number, ball: BallId, n: number) => [
  ...Array.from({ length: n }, () => stroke(hole, ball)),
  holed(hole, ball),
];
const features = { order: true, coupon: true, stats: true };

describe('momentKind', () => {
  const aces = [allAtTee(1), holeOut(1, 'A', 1), holeOut(1, 'B', 1), holeOut(1, 'C', 1)];

  it('plays the coupon for every hole in one, while the venue has coupons', () => {
    const game = play(aces);
    for (const ball of ['A', 'B', 'C']) {
      expect(momentKind(game, { ball, hole: 1 }, features)).toBe('coupon');
      expect(momentKind(game, { ball, hole: 1 }, { ...features, coupon: false })).toBe('later');
    }
  });

  it('plays no coupon for a hole in one whose coupon another phone has used', () => {
    const redeemed = { type: 'couponRedeemed', coupons: [play(aces).coupons[1].id] } as const;
    const game = play([...aces, redeemed]);
    expect(momentKind(game, { ball: 'B', hole: 1 }, features)).toBe('later');
    expect(momentKind(game, { ball: 'C', hole: 1 }, features)).toBe('coupon');
  });
});

describe('holdTurn', () => {
  it('keeps the turn on the ball that holed in one until its moment lets it go', () => {
    const game = play([allAtTee(1), holeOut(1, 'A', 1)]);
    expect(game.activeBall).toBe('B');
    const held = holdTurn(game, round, { ball: 'A', hole: 1 });
    expect(held.activeBall).toBe('A');
    expect(held.currentHole).toBe(1);
    expect(held.upNext).toEqual(['B', 'C']);
    const view = roundView(held, round);
    expect(view.live).toBe('A');
    expect(view.next).toBe('B');
    expect(view.balls[0].glyph).toBe('1');
    expect(view.rows[0]).toMatchObject({ value: '1', bold: true, done: false });
    expect(view.activeRow).toBe(0);
  });

  it('keeps the hole on screen when the hole in one finished it', () => {
    const game = play([allAtTee(1), holeOut(1, 'A', 2), holeOut(1, 'B', 3), holeOut(1, 'C', 1)]);
    expect(game.currentHole).toBe(2);
    const held = holdTurn(game, round, { ball: 'C', hole: 1 });
    expect(held.currentHole).toBe(1);
    expect(held.activeBall).toBe('C');
    expect(held.upNext).toEqual([]);
    expect(held.turnOrder).toEqual(['A', 'B', 'C']);
    const view = roundView(held, round);
    expect(view.rows.map((r) => r.done)).toEqual([true, true, false]);
  });

  it('keeps the round going on screen when the hole in one ended it', () => {
    const game = play([
      allAtTee(1),
      holeOut(1, 'A', 2),
      holeOut(1, 'B', 2),
      holeOut(1, 'C', 2),
      allAtTee(2),
      holeOut(2, 'A', 2),
      holeOut(2, 'B', 2),
      holeOut(2, 'C', 1),
    ]);
    expect(game.status).toBe('ended');
    const held = holdTurn(game, round, { ball: 'C', hole: 2 });
    expect(held.status).toBe('playing');
    expect(held.activeBall).toBe('C');
    expect(roundView(held, round).hole).toBe(2);
  });

  it('lets the rest of the game go on meanwhile (a name typed on another phone)', () => {
    const game = play([allAtTee(1), holeOut(1, 'A', 1), named('B', 'Robin')]);
    const held = holdTurn(game, round, { ball: 'A', hole: 1 });
    expect(held.players.find((p) => p.ball === 'B')?.name).toBe('Robin');
  });
});

describe('momentContent', () => {
  it('says who aced which hole, in their ball’s colours', () => {
    const game = play([named('A', 'Alex'), allAtTee(1), holeOut(1, 'A', 1)]);
    expect(momentContent(game, round, { ball: 'A', hole: 1 }, 'later')).toEqual({
      ball: 'A',
      seat: 0,
      print: '#0B6FD8',
      fill: '#6EB0F5',
      aceLine: 'Alex aced hole 1',
      announcement: 'Hole in one! Alex aced hole 1',
    });
    expect(momentContent(game, round, { ball: 'A', hole: 1 }, 'coupon').announcement).toBe(
      'Hole in one! Alex aced hole 1. A free drink, on the house.',
    );
  });
});

describe('unseenHolesInOne', () => {
  it('finds each hole in one once, even when a fix takes it away and gives it back', () => {
    const seen = new Set<string>();
    expect(unseenHolesInOne(seen, [{ ball: 'A', hole: 1 }])).toEqual([{ ball: 'A', hole: 1 }]);
    expect(unseenHolesInOne(seen, [{ ball: 'A', hole: 1 }])).toEqual([]);
    expect(unseenHolesInOne(seen, [])).toEqual([]);
    expect(unseenHolesInOne(seen, [{ ball: 'A', hole: 1 }])).toEqual([]);
    expect(
      unseenHolesInOne(seen, [
        { ball: 'A', hole: 1 },
        { ball: 'B', hole: 1 },
      ]),
    ).toEqual([{ ball: 'B', hole: 1 }]);
  });
});

describe('firstUnseen', () => {
  it('finds the next hole in one not seen yet, without marking it', () => {
    const seen = new Set<string>(['A@1']);
    const list = [
      { ball: 'A', hole: 1 },
      { ball: 'B', hole: 1 },
    ];
    expect(firstUnseen(seen, list)).toEqual({ ball: 'B', hole: 1 });
    expect(firstUnseen(seen, list)).toEqual({ ball: 'B', hole: 1 });
    unseenHolesInOne(seen, list);
    expect(firstUnseen(seen, list)).toBeNull();
  });
});

describe('missedPlays', () => {
  it('plays a missed one while it is the latest and its hole is still being played', () => {
    const game = play([allAtTee(1), holeOut(1, 'A', 1), stroke(1, 'B')]);
    expect(missedPlays(game, { ball: 'A', hole: 1 })).toBe(true);
  });

  it('does not once a later hole in one has come in', () => {
    const game = play([allAtTee(1), holeOut(1, 'A', 1), holeOut(1, 'B', 1)]);
    expect(missedPlays(game, { ball: 'A', hole: 1 })).toBe(false);
    expect(missedPlays(game, { ball: 'B', hole: 1 })).toBe(true);
  });

  it('plays after the hole it finished, until a ball is on the next tee', () => {
    const done = [allAtTee(1), holeOut(1, 'B', 2), holeOut(1, 'C', 2), holeOut(1, 'A', 1)];
    expect(missedPlays(play(done), { ball: 'A', hole: 1 })).toBe(true);
    expect(missedPlays(play([...done, tee(2, 'A')]), { ball: 'A', hole: 1 })).toBe(false);
  });
});

describe('finishedAtOnce', () => {
  const hole1 = [allAtTee(1), holeOut(1, 'A', 3), holeOut(1, 'B', 3), holeOut(1, 'C', 3)];
  const toLastTurn = [...hole1, allAtTee(2), holeOut(2, 'A', 3), holeOut(2, 'B', 3)];

  it('holds for the rest of the round coming in at once, holes in one and all', () => {
    const before = play(hole1);
    const rest = [allAtTee(2), holeOut(2, 'A', 1), holeOut(2, 'B', 3), holeOut(2, 'C', 1)];
    const after = play([...hole1, ...rest]);
    expect(after.status).toBe('ended');
    expect(after.holesInOne).toHaveLength(2);
    expect(finishedAtOnce(before, after)).toBe(true);
  });

  it('does not hold for a hole in one that ends the round by itself', () => {
    const before = play(toLastTurn);
    const after = play([...toLastTurn, holeOut(2, 'C', 1)]);
    expect(after.status).toBe('ended');
    expect(finishedAtOnce(before, after)).toBe(false);
  });

  it('does not hold for turns that come together while the round goes on', () => {
    const before = play([allAtTee(1)]);
    const after = play([allAtTee(1), holeOut(1, 'A', 1), holeOut(1, 'B', 1)]);
    expect(after.status).toBe('playing');
    expect(finishedAtOnce(before, after)).toBe(false);
  });
});

describe('moments (the queue)', () => {
  const a = { hio: { ball: 'A', hole: 1 }, kind: 'coupon' as const };
  const b = { hio: { ball: 'B', hole: 1 }, kind: 'later' as const };

  it('plays one at a time: the turn is held on it until it passes', () => {
    let state = moments(emptyMoments(), { type: 'found', found: [a] });
    expect(state.current).toMatchObject({ hio: a.hio, kind: 'coupon', stage: 'waiting' });
    expect(heldHoleInOne(state)).toEqual(a.hio);
    expect(momentsBusy(state)).toBe(true);
    const id = state.current!.id;
    state = moments(state, { type: 'started', id });
    expect(state.current?.stage).toBe('playing');
    state = moments(state, { type: 'passed', id });
    expect(state.current?.stage).toBe('passed');
    expect(heldHoleInOne(state)).toBeNull();
    expect(momentsBusy(state)).toBe(true);
    state = moments(state, { type: 'ended', id });
    expect(state.current).toBeNull();
    expect(momentsBusy(state)).toBe(false);
  });

  it('holds the turn for the next one as soon as the first has passed', () => {
    let state = moments(emptyMoments(), { type: 'found', found: [a] });
    const first = state.current!.id;
    state = moments(state, { type: 'started', id: first });
    state = moments(state, { type: 'found', found: [b] });
    expect(heldHoleInOne(state)).toEqual(a.hio);
    state = moments(state, { type: 'passed', id: first });
    expect(heldHoleInOne(state)).toEqual(b.hio);
    state = moments(state, { type: 'ended', id: first });
    expect(state.current).toMatchObject({ hio: b.hio, stage: 'waiting' });
    expect(heldHoleInOne(state)).toEqual(b.hio);
  });

  it('shows a waiting coupon on the Order tab, hidden while a coupon moment is on its way to it', () => {
    expect(couponBadge(true, emptyMoments(), null)).toBe(true);
    expect(couponBadge(false, emptyMoments(), null)).toBe(false);
    let state = moments(emptyMoments(), { type: 'found', found: [a, b] });
    const id = state.current!.id;
    expect(couponBadge(true, state, null)).toBe(false);
    state = moments(state, { type: 'started', id });
    expect(couponBadge(true, state, null)).toBe(false);
    expect(couponBadge(true, state, id)).toBe(true);
    const later = moments(emptyMoments(), { type: 'found', found: [b] });
    expect(couponBadge(true, later, null)).toBe(true);
    const queued = moments(later, { type: 'found', found: [a] });
    expect(couponBadge(true, queued, null)).toBe(false);
  });

  it('ignores a step for a moment that is not the current one', () => {
    const state = moments(emptyMoments(), { type: 'found', found: [a] });
    expect(moments(state, { type: 'passed', id: 99 })).toBe(state);
  });

  it('keeps the latest of what has not started as missed once a page covers the round; one playing goes on', () => {
    let state = moments(emptyMoments(), { type: 'found', found: [a, b] });
    expect(moments(state, { type: 'covered' })).toMatchObject({
      current: null,
      queue: [],
      missed: b.hio,
    });
    state = moments(state, { type: 'started', id: state.current!.id });
    const covered = moments(state, { type: 'covered' });
    expect(covered.current).toEqual(state.current);
    expect(covered.queue).toEqual([]);
    expect(moments(covered, { type: 'covered' })).toBe(covered);
  });

  it('keeps only the latest missed one, and plays it as you come back if it still may', () => {
    let state = moments(emptyMoments(), { type: 'missed', hio: a.hio });
    state = moments(state, { type: 'missed', hio: b.hio });
    expect(momentsBusy(state)).toBe(false);
    const back = moments(state, { type: 'back', kind: 'later' });
    expect(back).toMatchObject({ current: { hio: b.hio, kind: 'later' }, missed: null });
    expect(moments(state, { type: 'back', kind: null })).toMatchObject({
      current: null,
      missed: null,
    });
    expect(moments(state, { type: 'caughtUp' }).missed).toBeNull();
  });
});
