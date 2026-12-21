import { createStore, type StoreApi } from 'zustand/vanilla';

import {
  courseInPlay,
  gameState,
  nextRoundOf,
  startingOn,
  type BallId,
  type CouponId,
  type CourseId,
  type GameRules,
  type GameState,
  type Round,
  type RoundEvent,
  type ScoreField,
} from '@/domain';

import { backoffDelay } from './backoff';
import type {
  ConnectionStatus,
  NextRoundResult,
  PhoneId,
  RoundService,
  RoundSession,
  SendResult,
} from './round-service';
import { systemScheduler, type Scheduler } from './scheduler';
import type { KeyValueStorage } from './storage';

export const JOIN_CODE_KEY = 'round.joinCode';
export const PHONE_ID_KEY = 'round.phoneId';
export const ENTERED_KEY = 'round.entered';

export type JoinStatus = 'idle' | 'resuming' | 'joining' | 'joined' | 'wrongCode' | 'unreachable';

export interface RoundState {
  joinStatus: JoinStatus;
  connection: 'offline' | ConnectionStatus;
  joinCode: string | null;
  round: Round | null;
  events: RoundEvent[];
  game: GameState | null;
  claimedBall: BallId | null;
  enteredRound: boolean;
  nextRound: string | null;
  scoreField: ScoreField | null;
  rules: GameRules;
  pickedCourse: CourseId | null;

  join(code: string): Promise<JoinStatus>;
  resume(): Promise<JoinStatus>;
  leave(): Promise<void>;
  playNextRound(): Promise<SendResult>;
  claimBall(ball: BallId): Promise<SendResult>;
  releaseBall(ball: BallId): Promise<SendResult>;
  nameBall(ball: BallId, name: string): Promise<SendResult>;
  fixScore(hole: number, ball: BallId, strokes: number): Promise<SendResult>;
  redeemCoupon(coupons: readonly CouponId[]): Promise<SendResult>;
  loadScoreField(): Promise<void>;
  setEnteredRound(entered: boolean): Promise<void>;
  setRules(rules: GameRules): void;
  setPickedCourse(id: CourseId | null): void;
}

interface RoundStoreOptions {
  service: RoundService;
  storage: KeyValueStorage;
  rules: GameRules;
  pickedCourse?: CourseId | null;
  newPhoneId?: () => PhoneId;
  scheduler?: Scheduler;
  random?: () => number;
}

export type RoundStore = StoreApi<RoundState>;

const noRound = {
  joinCode: null,
  round: null,
  events: [],
  game: null,
  claimedBall: null,
  enteredRound: false,
  nextRound: null,
  scoreField: null,
} satisfies Partial<RoundState>;

export function createRoundStore(options: RoundStoreOptions): RoundStore {
  const { service, storage } = options;
  const newPhoneId = options.newPhoneId ?? randomPhoneId;
  const scheduler = options.scheduler ?? systemScheduler;
  let session: RoundSession | null = null;
  let joined: Round | null = null;
  let unsubscribe: (() => void) | null = null;
  // Bumped by every join and leave, so a join that finishes late is dropped.
  let attempt = 0;
  let cancelRetry: (() => void) | null = null;
  let fieldWanted = false;

  const phoneId = async () => {
    const saved = await storage.getItem(PHONE_ID_KEY);
    if (saved) return saved;
    const id = newPhoneId();
    await storage.setItem(PHONE_ID_KEY, id);
    return id;
  };

  const disconnect = () => {
    cancelRetry?.();
    cancelRetry = null;
    fieldWanted = false;
    unsubscribe?.();
    session?.close();
    unsubscribe = null;
    session = null;
    joined = null;
  };

  return createStore<RoundState>()((set, get) => {
    const derive = (
      events: RoundEvent[],
      { rules, pickedCourse } = get(),
    ): Pick<RoundState, 'round' | 'game' | 'nextRound'> &
      Partial<Pick<RoundState, 'scoreField'>> => {
      if (!joined) return { round: null, game: null, nextRound: null };
      const start = startingOn(joined, pickedCourse);
      const course = courseInPlay(start, events);
      const { round: was } = get();
      const same =
        was !== null && was.id === joined.id && was.balls === joined.balls && was.course === course;
      const round = same ? was : course === start.course ? start : { ...start, course };
      const game = gameState(start, events, rules);
      const nextRound = nextRoundOf(events);
      return same ? { round, game, nextRound } : { round, game, nextRound, scoreField: null };
    };

    const receive = (incoming: readonly RoundEvent[]) => {
      const { events } = get();
      const merged = mergeEvents(events, incoming);
      if (merged === events) return;
      set({ events: merged, ...derive(merged) });
    };

    const connect = async (
      code: string,
      status: 'joining' | 'resuming' | 'retry',
      tries = 0,
    ): Promise<JoinStatus> => {
      const mine = ++attempt;
      disconnect();
      if (status !== 'retry') set({ ...noRound, joinStatus: status, connection: 'offline' });
      const result = await service.join(code, await phoneId());
      if (mine !== attempt) {
        if (result.ok) result.session.close();
        return get().joinStatus;
      }
      if (!result.ok) {
        if (result.reason === 'wrongCode') {
          set({ joinStatus: status === 'retry' ? 'idle' : 'wrongCode' });
        } else {
          set({ joinStatus: 'unreachable' });
        }
        if (result.reason === 'unreachable' && status !== 'joining') {
          cancelRetry = scheduler.schedule(
            () => void connect(code, 'retry', tries + 1),
            backoffDelay(tries + 1, options.random),
          );
        }
        if (result.reason === 'wrongCode') await storage.removeItem(JOIN_CODE_KEY);
        return get().joinStatus;
      }

      const entered = (await storage.getItem(ENTERED_KEY)) === result.session.round.id;
      if (mine !== attempt) {
        result.session.close();
        return get().joinStatus;
      }
      await follow(result, { enteredRound: entered });
      return 'joined';
    };

    const follow = async (
      { session: next, claimedBall }: Extract<NextRoundResult, { ok: true }>,
      fresh: Partial<Pick<RoundState, 'enteredRound' | 'events'>>,
    ) => {
      session = next;
      joined = next.round;
      set({
        ...fresh,
        joinStatus: 'joined',
        joinCode: joined.joinCode,
        claimedBall,
        ...derive([]),
      });
      unsubscribe = next.subscribe({
        onEvents: receive,
        onConnection: (connection) => {
          set({ connection });
          if (connection === 'connected' && fieldWanted) void get().loadScoreField();
        },
      });
      await storage.setItem(JOIN_CODE_KEY, joined.joinCode);
    };

    // Refused, not queued, while reconnecting: a late send could overwrite another phone's change.
    const send = (action: (session: RoundSession) => Promise<SendResult>): Promise<SendResult> =>
      session && get().connection !== 'reconnecting'
        ? action(session)
        : Promise.resolve({ ok: false, reason: 'unreachable' });

    return {
      ...noRound,
      joinStatus: 'idle',
      connection: 'offline',
      rules: options.rules,
      pickedCourse: options.pickedCourse ?? null,

      join: (code) => connect(code.trim(), 'joining'),

      async resume() {
        const mine = ++attempt;
        set({ joinStatus: 'resuming' });
        const code = await storage.getItem(JOIN_CODE_KEY);
        if (mine !== attempt) return get().joinStatus;
        if (!code) {
          set({ joinStatus: 'idle' });
          return 'idle';
        }
        const status = await connect(code, 'resuming');
        if (status === 'wrongCode') set({ joinStatus: 'idle' });
        return get().joinStatus;
      },

      async leave() {
        attempt++;
        disconnect();
        set({ ...noRound, joinStatus: 'idle', connection: 'offline' });
        await storage.removeItem(JOIN_CODE_KEY);
        await storage.removeItem(ENTERED_KEY);
      },

      async playNextRound() {
        const from = session;
        if (!from || get().connection === 'reconnecting') {
          return { ok: false, reason: 'unreachable' };
        }
        const mine = attempt;
        const result = await from.nextRound();
        if (!result.ok) return result;
        if (mine !== attempt || session !== from) {
          const there = joined?.id === result.session.round.id;
          result.session.close();
          return there ? { ok: true } : { ok: false, reason: 'unreachable' };
        }
        disconnect();
        await follow(result, { enteredRound: false, events: [] });
        await storage.removeItem(ENTERED_KEY);
        return { ok: true };
      },

      async setEnteredRound(entered) {
        const id = get().round?.id;
        if (!id) return;
        set({ enteredRound: entered });
        if (entered) await storage.setItem(ENTERED_KEY, id);
        else await storage.removeItem(ENTERED_KEY);
      },

      claimBall: (ball) =>
        send(async (s) => {
          const result = await s.claimBall(ball);
          if (result.ok && s === session) set({ claimedBall: ball });
          return result;
        }),
      releaseBall: (ball) =>
        send(async (s) => {
          const result = await s.releaseBall(ball);
          if (result.ok && s === session && get().claimedBall === ball) set({ claimedBall: null });
          return result;
        }),
      nameBall: (ball, name) => send((s) => s.nameBall(ball, name)),
      fixScore: (hole, ball, strokes) => send((s) => s.fixScore(hole, ball, strokes)),
      redeemCoupon: (coupons) => service.redeemCoupon(coupons),

      async loadScoreField() {
        const { round, scoreField } = get();
        const s = session;
        if (!s || !round || scoreField) return;
        const field = await s.scoreField(round.course.id).catch(() => null);
        if (s !== session || get().round !== round) return;
        fieldWanted = !field;
        if (field) set({ scoreField: field });
      },

      setRules(rules) {
        set({ rules, ...derive(get().events, { ...get(), rules }) });
      },

      setPickedCourse(pickedCourse) {
        if (pickedCourse === get().pickedCourse) return;
        set({ pickedCourse, ...derive(get().events, { ...get(), pickedCourse }) });
      },
    };
  });
}

function mergeEvents(events: readonly RoundEvent[], incoming: readonly RoundEvent[]): RoundEvent[] {
  const seen = new Set(events.map((e) => e.seq));
  const fresh = incoming.filter((e) => {
    if (seen.has(e.seq)) return false;
    seen.add(e.seq);
    return true;
  });
  if (fresh.length === 0) return events as RoundEvent[];
  const last = events.at(-1)?.seq ?? -Infinity;
  const inOrder = fresh.every((e, i) => e.seq > (i === 0 ? last : fresh[i - 1].seq));
  return inOrder ? [...events, ...fresh] : [...events, ...fresh].sort((a, b) => a.seq - b.seq);
}

function randomPhoneId(): PhoneId {
  return `phone-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
