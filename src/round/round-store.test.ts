import type { Round, RoundEvent } from '@/domain';
import type { VenueId } from '@/venue/types';

import type { RoundListener, RoundService, RoundSession } from './round-service';
import { ENTERED_KEY, JOIN_CODE_KEY, PHONE_ID_KEY, createRoundStore } from './round-store';
import { createSimulator } from './simulator';
import { memoryStorage, type KeyValueStorage } from './storage';
import { createManualScheduler } from './testing/manual-scheduler';

const rules = { strokeCap: 9 };

function setup(
  options: { storage?: KeyValueStorage & { data: Map<string, string> }; venue?: VenueId } = {},
) {
  const scheduler = createManualScheduler();
  const { service, controls: simulator } = createSimulator({ scheduler });
  const round = simulator.startRound({ seed: 5, ballCount: 4, venue: options.venue });
  const storage = options.storage ?? memoryStorage();
  let phones = 0;
  const store = createRoundStore({
    service,
    storage,
    rules,
    newPhoneId: () => `phone-${++phones}`,
  });
  return { scheduler, service, simulator, round, storage, store };
}

function fakeService(round: Round) {
  const listeners = new Set<RoundListener>();
  const service: RoundService = {
    join: async (code) =>
      code === round.joinCode
        ? { ok: true, session: fakeSession(), claimedBall: null }
        : { ok: false, reason: 'wrongCode' },
    redeemCoupon: async () => ({ ok: true }),
  };
  const fakeSession = (): RoundSession => ({
    round,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    claimBall: async () => ({ ok: true }),
    releaseBall: async () => ({ ok: true }),
    nameBall: async () => ({ ok: true }),
    fixScore: async () => ({ ok: true }),
    scoreField: async () => null,
    nextRound: async () => ({ ok: false, reason: 'invalid' }),
    close: () => listeners.clear(),
  });
  const push = (...events: RoundEvent[]) => listeners.forEach((l) => l.onEvents(events));
  return { service, push, listeners };
}

const fakeRound: Round = {
  id: 'round-1',
  joinCode: '4321',
  venue: 'cync',
  dayPass: false,
  course: {
    holes: [
      { number: 1, par: 2 },
      { number: 2, par: 3 },
    ],
  },
  balls: [
    { id: 'red', colorName: 'Red' },
    { id: 'blue', colorName: 'Blue' },
  ],
};

describe('the round store', () => {
  describe('joining', () => {
    it('turns down a wrong join code and saves nothing', async () => {
      const { store, storage, round } = setup();
      const wrong = round.joinCode === '0000' ? '0001' : '0000';
      await expect(store.getState().join(wrong)).resolves.toBe('wrongCode');
      expect(store.getState()).toMatchObject({ joinStatus: 'wrongCode', round: null });
      expect(storage.data.get(JOIN_CODE_KEY)).toBeUndefined();
    });

    it('joins, saves the join code and derives the game state', async () => {
      const { store, storage, round } = setup();
      const joining = store.getState().join(round.joinCode);
      expect(store.getState().joinStatus).toBe('joining');
      await expect(joining).resolves.toBe('joined');
      expect(store.getState()).toMatchObject({
        joinStatus: 'joined',
        connection: 'connected',
        joinCode: round.joinCode,
        round,
      });
      expect(store.getState().game?.status).toBe('notStarted');
      expect(storage.data.get(JOIN_CODE_KEY)).toBe(round.joinCode);
    });

    it('keeps one phone id across joins and relaunches', async () => {
      const { store, storage, round } = setup();
      await store.getState().join(round.joinCode);
      const phone = storage.data.get(PHONE_ID_KEY);
      expect(phone).toBe('phone-1');
      await store.getState().leave();
      await store.getState().join(round.joinCode);
      expect(storage.data.get(PHONE_ID_KEY)).toBe(phone);
    });
  });

  describe('events', () => {
    it('orders events by seq and drops a repeated one', async () => {
      const { service, push } = fakeService(fakeRound);
      const store = createRoundStore({ service, storage: memoryStorage(), rules });
      await store.getState().join('4321');
      push(
        { type: 'stroke', hole: 1, ball: 'red', seq: 2 },
        { type: 'ballAtTee', hole: 1, ball: 'red', seq: 1 },
      );
      push({ type: 'stroke', hole: 1, ball: 'red', seq: 2 });
      push({ type: 'stroke', hole: 1, ball: 'red', seq: 3 });
      expect(store.getState().events.map((e) => e.seq)).toEqual([1, 2, 3]);
      expect(store.getState().game?.scores[0].holes[0].strokes).toBe(2);
    });

    it('derives the game state with the current venue rules', async () => {
      const { service, push } = fakeService(fakeRound);
      const store = createRoundStore({ service, storage: memoryStorage(), rules });
      await store.getState().join('4321');
      push(
        ...Array.from(
          { length: 5 },
          (_, i) => ({ type: 'stroke', hole: 1, ball: 'red', seq: i + 1 }) as const,
        ),
      );
      expect(store.getState().game?.scores[0].holes[0]).toMatchObject({ strokes: 5, finish: null });

      store.getState().setRules({ strokeCap: 3 });
      expect(store.getState().game?.scores[0].holes[0].strokes).toBe(3);
    });

    it('stops following the round after leaving', async () => {
      const { service, push, listeners } = fakeService(fakeRound);
      const storage = memoryStorage();
      const store = createRoundStore({ service, storage, rules });
      await store.getState().join('4321');
      await store.getState().leave();
      expect(listeners.size).toBe(0);
      push({ type: 'ballAtTee', hole: 1, ball: 'red', seq: 1 });
      expect(store.getState()).toMatchObject({
        joinStatus: 'idle',
        connection: 'offline',
        joinCode: null,
        round: null,
        events: [],
        game: null,
      });
      expect(storage.data.get(JOIN_CODE_KEY)).toBeUndefined();
    });

    it('ignores a join that finishes after leaving', async () => {
      const { store, round } = setup();
      const joining = store.getState().join(round.joinCode);
      await store.getState().leave();
      await joining;
      expect(store.getState()).toMatchObject({ joinStatus: 'idle', round: null });
    });
  });

  describe('sending', () => {
    it('claims a ball for this phone', async () => {
      const { store, round } = setup();
      await store.getState().join(round.joinCode);
      await expect(store.getState().claimBall(round.balls[1].id)).resolves.toEqual({ ok: true });
      expect(store.getState().claimedBall).toBe(round.balls[1].id);
      expect(store.getState().game?.players[1].claimed).toBe(true);

      await expect(store.getState().claimBall(round.balls[2].id)).resolves.toEqual({
        ok: false,
        reason: 'alreadyClaimed',
      });
      expect(store.getState().claimedBall).toBe(round.balls[1].id);
    });

    it('releases this phone’s ball, so it can claim another', async () => {
      const { store, round } = setup();
      await store.getState().join(round.joinCode);
      const [a, b] = round.balls.map((ball) => ball.id);
      await store.getState().claimBall(a);
      await expect(store.getState().releaseBall(a)).resolves.toEqual({ ok: true });
      expect(store.getState().claimedBall).toBeNull();
      expect(store.getState().game?.players[0].claimed).toBe(false);
      await expect(store.getState().claimBall(b)).resolves.toEqual({ ok: true });
      expect(store.getState().claimedBall).toBe(b);
    });

    it('names a ball and fixes a score', async () => {
      const { store, round } = setup();
      await store.getState().join(round.joinCode);
      const ball = round.balls[0].id;
      await store.getState().nameBall(ball, 'Mees');
      expect(store.getState().game?.players[0]).toMatchObject({ name: 'Mees', named: true });
      await expect(store.getState().fixScore(1, ball, 3)).resolves.toEqual({ ok: true });
      expect(store.getState().events.at(-1)).toMatchObject({ type: 'scoreFixed', strokes: 3 });
    });

    it('cannot send without a round', async () => {
      const { store } = setup();
      await expect(store.getState().nameBall('red', 'Mees')).resolves.toEqual({
        ok: false,
        reason: 'unreachable',
      });
    });
  });

  describe('the score field (Results’ leaderboard)', () => {
    it('loads the round’s field once, and forgets it on leaving', async () => {
      const { store, round } = setup();
      expect(store.getState().scoreField).toBeNull();
      await store.getState().join(round.joinCode);
      await store.getState().loadScoreField();
      const field = store.getState().scoreField;
      expect(field?.totals.length).toBeGreaterThan(0);
      await store.getState().loadScoreField();
      expect(store.getState().scoreField).toBe(field);
      await store.getState().leave();
      expect(store.getState().scoreField).toBeNull();
    });
  });

  describe('resuming after a relaunch', () => {
    it('does nothing without a saved join code', async () => {
      const { store } = setup();
      await expect(store.getState().resume()).resolves.toBe('idle');
      expect(store.getState().joinStatus).toBe('idle');
    });

    it('joins the saved round again, with the ball this phone claimed', async () => {
      const first = setup();
      await first.store.getState().join(first.round.joinCode);
      await first.store.getState().claimBall(first.round.balls[3].id);
      await first.store.getState().nameBall(first.round.balls[3].id, 'Mees');

      const store = createRoundStore({
        service: first.service,
        storage: first.storage,
        rules,
        newPhoneId: () => 'a-new-phone',
      });
      const resuming = store.getState().resume();
      expect(store.getState().joinStatus).toBe('resuming');
      await expect(resuming).resolves.toBe('joined');
      expect(store.getState()).toMatchObject({
        joinCode: first.round.joinCode,
        claimedBall: first.round.balls[3].id,
      });
      expect(store.getState().game?.players[3].name).toBe('Mees');
    });

    it('remembers that this phone went on to the round, until it goes back or leaves', async () => {
      const first = setup();
      await first.store.getState().join(first.round.joinCode);
      expect(first.store.getState().enteredRound).toBe(false);
      await first.store.getState().setEnteredRound(true);
      expect(first.storage.data.get(ENTERED_KEY)).toBe(first.round.id);

      const relaunch = () =>
        createRoundStore({ service: first.service, storage: first.storage, rules });
      const store = relaunch();
      await store.getState().resume();
      expect(store.getState().enteredRound).toBe(true);

      await store.getState().setEnteredRound(false);
      const again = relaunch();
      await again.getState().resume();
      expect(again.getState().enteredRound).toBe(false);

      await again.getState().setEnteredRound(true);
      await again.getState().leave();
      expect(again.getState().enteredRound).toBe(false);
      expect(first.storage.data.get(ENTERED_KEY)).toBeUndefined();
    });

    it('does not carry going on to the round over to another round', async () => {
      const storage = memoryStorage({ [ENTERED_KEY]: '0000' });
      const { store, round } = setup({ storage });
      await store.getState().join(round.joinCode);
      expect(store.getState().enteredRound).toBe(false);
    });

    it('forgets a saved code whose round is gone', async () => {
      const storage = memoryStorage({ [JOIN_CODE_KEY]: '9999', [PHONE_ID_KEY]: 'me' });
      const { store } = setup({ storage });
      await expect(store.getState().resume()).resolves.toBe('idle');
      expect(store.getState().joinStatus).toBe('idle');
      expect(storage.data.get(JOIN_CODE_KEY)).toBeUndefined();
    });
  });

  describe('the next round on a day pass', () => {
    it('hears it start, then moves on with this phone’s ball claimed and named, not entered', async () => {
      const { store, simulator, round, storage } = setup({ venue: 'par' });
      const ball = round.balls[1].id;
      await store.getState().join(round.joinCode);
      await store.getState().claimBall(ball);
      await store.getState().nameBall(ball, 'Mees');
      await store.getState().setEnteredRound(true);

      simulator.startNextRoundElsewhere();
      const next = store.getState().nextRound;
      expect(next).not.toBeNull();
      expect(store.getState().round?.id).toBe(round.id);

      await expect(store.getState().playNextRound()).resolves.toEqual({ ok: true });
      expect(store.getState()).toMatchObject({
        joinStatus: 'joined',
        joinCode: round.joinCode,
        claimedBall: ball,
        enteredRound: false,
        nextRound: null,
      });
      expect(store.getState().round?.id).toBe(next);
      expect(store.getState().game?.players[1]).toMatchObject({ name: 'Mees', claimed: true });
      expect(storage.data.get(ENTERED_KEY)).toBeUndefined();
    });

    it('stays in the round when it isn’t a day pass', async () => {
      const { store, round } = setup();
      await store.getState().join(round.joinCode);
      await expect(store.getState().playNextRound()).resolves.toEqual({
        ok: false,
        reason: 'invalid',
      });
      expect(store.getState().round?.id).toBe(round.id);
    });
  });

  describe('on a venue with several courses', () => {
    const fern = { id: 'fern', holes: fakeRound.course.holes };
    const slate = {
      id: 'slate',
      holes: [
        { number: 1, par: 3 },
        { number: 2, par: 4 },
      ],
    };
    const parRound: Round = { ...fakeRound, course: fern, courses: [fern, slate] };

    async function joinPar(pickedCourse: string | null) {
      const { service, push } = fakeService(parRound);
      const store = createRoundStore({ service, storage: memoryStorage(), rules, pickedCourse });
      await store.getState().join(parRound.joinCode);
      return { store, push };
    }

    it('shows the pick until a ball lands on a tee', async () => {
      const { store } = await joinPar('slate');
      expect(store.getState().round?.course).toBe(slate);
      store.getState().setPickedCourse('fern');
      expect(store.getState().round?.course).toBe(fern);
    });

    it('moves to the course of the tee a ball lands on, keeping the round’s screen', async () => {
      const { store, push } = await joinPar('fern');
      const before = store.getState().round!;
      push({ seq: 1, type: 'ballAtTee', hole: 1, ball: 'red', course: 'slate' });
      const { round, game } = store.getState();
      expect(round?.course).toBe(slate);
      expect(round?.balls).toBe(before.balls);
      expect(game?.scores[0].holes[0].par).toBe(3);

      push({ seq: 2, type: 'stroke', hole: 1, ball: 'red', course: 'slate' });
      expect(store.getState().round).toBe(round);
      store.getState().setPickedCourse('fern');
      expect(store.getState().round?.course).toBe(slate);
    });
  });
});
