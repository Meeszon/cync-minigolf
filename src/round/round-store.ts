// The app's round state, fed by a RoundService: the round, its raw events and the game state
// derived from them with the venue's rules. The join code is saved, so a relaunch resumes.

import { createStore, type StoreApi } from 'zustand/vanilla';

import {
  gameState,
  type BallId,
  type GameRules,
  type GameState,
  type Round,
  type RoundEvent,
  type ScoreField,
} from '@/domain';

import type {
  ConnectionStatus,
  PhoneId,
  RoundService,
  RoundSession,
  SendResult,
} from './round-service';
import type { KeyValueStorage } from './storage';

export const JOIN_CODE_KEY = 'round.joinCode';
export const PHONE_ID_KEY = 'round.phoneId';
/** The join code of the round this phone went on to (Join the round on Your group). */
export const ENTERED_KEY = 'round.entered';

/**
 * - idle: no round.
 * - resuming: joining the saved round after a relaunch.
 * - joining: joining a typed or scanned code.
 * - joined: in the round; events arrive.
 * - wrongCode: no round has that code (the Join screen shakes).
 * - unreachable: the round service could not be reached.
 */
export type JoinStatus = 'idle' | 'resuming' | 'joining' | 'joined' | 'wrongCode' | 'unreachable';

export interface RoundState {
  joinStatus: JoinStatus;
  /** offline: not in a round. */
  connection: 'offline' | ConnectionStatus;
  joinCode: string | null;
  round: Round | null;
  /** Every event of the round, ordered by `seq`, each `seq` once. */
  events: RoundEvent[];
  /** Derived from `events` with `rules`. Null without a round. */
  game: GameState | null;
  /** The ball this phone claimed (Pick your ball). */
  claimedBall: BallId | null;
  /**
   * This phone went on to the round (Join the round on Your group) and has not gone back. Saved,
   * so a relaunch goes back to the round screen rather than to Your group.
   */
  enteredRound: boolean;
  /** Everyone who played the course lately (Results' leaderboard), once loaded. */
  scoreField: ScoreField | null;
  rules: GameRules;

  join(code: string): Promise<JoinStatus>;
  /** Joins the saved round again, if there is one. */
  resume(): Promise<JoinStatus>;
  /** Leaves the round and forgets its join code. */
  leave(): Promise<void>;
  claimBall(ball: BallId): Promise<SendResult>;
  /** Lets go of this phone's ball (Back from Your name): an open seat again. */
  releaseBall(ball: BallId): Promise<SendResult>;
  nameBall(ball: BallId, name: string): Promise<SendResult>;
  fixScore(hole: number, ball: BallId, strokes: number): Promise<SendResult>;
  /** Uses the round's coupon (once per round, any phone). */
  redeemCoupon(): Promise<SendResult>;
  /** Fetches the round's score field (Results' leaderboard), unless it is there already. */
  loadScoreField(): Promise<void>;
  /** On to the round screen (true), or back to Your group from it (false). */
  setEnteredRound(entered: boolean): Promise<void>;
  /** The venue's rules changed (the dev venue switch). */
  setRules(rules: GameRules): void;
}

export interface RoundStoreOptions {
  service: RoundService;
  /** Keeps the join code and this phone's id. AsyncStorage in the app. */
  storage: KeyValueStorage;
  rules: GameRules;
  newPhoneId?: () => PhoneId;
}

export type RoundStore = StoreApi<RoundState>;

const noRound = {
  joinCode: null,
  round: null,
  events: [],
  game: null,
  claimedBall: null,
  enteredRound: false,
  scoreField: null,
} satisfies Partial<RoundState>;

export function createRoundStore(options: RoundStoreOptions): RoundStore {
  const { service, storage } = options;
  const newPhoneId = options.newPhoneId ?? randomPhoneId;
  let session: RoundSession | null = null;
  let unsubscribe: (() => void) | null = null;
  /** Bumped by every join and leave, so a join that finishes late is dropped. */
  let attempt = 0;

  const phoneId = async () => {
    const saved = await storage.getItem(PHONE_ID_KEY);
    if (saved) return saved;
    const id = newPhoneId();
    await storage.setItem(PHONE_ID_KEY, id);
    return id;
  };

  const disconnect = () => {
    unsubscribe?.();
    session?.close();
    unsubscribe = null;
    session = null;
  };

  return createStore<RoundState>()((set, get) => {
    const derive = (round: Round | null, events: RoundEvent[], rules: GameRules) =>
      round ? gameState(round, events, rules) : null;

    const receive = (incoming: readonly RoundEvent[]) => {
      const { round, events, rules } = get();
      const merged = mergeEvents(events, incoming);
      if (merged === events) return;
      set({ events: merged, game: derive(round, merged, rules) });
    };

    const connect = async (code: string, status: 'joining' | 'resuming'): Promise<JoinStatus> => {
      const mine = ++attempt;
      disconnect();
      set({ ...noRound, joinStatus: status, connection: 'offline' });
      const result = await service.join(code, await phoneId());
      if (mine !== attempt) {
        if (result.ok) result.session.close();
        return get().joinStatus;
      }
      if (!result.ok) {
        set({ joinStatus: result.reason });
        if (result.reason === 'wrongCode') await storage.removeItem(JOIN_CODE_KEY);
        return result.reason;
      }

      const entered = (await storage.getItem(ENTERED_KEY)) === result.session.round.joinCode;
      if (mine !== attempt) {
        result.session.close();
        return get().joinStatus;
      }
      session = result.session;
      const round = session.round;
      set({
        enteredRound: entered,
        joinStatus: 'joined',
        joinCode: round.joinCode,
        round,
        claimedBall: result.claimedBall,
        game: derive(round, [], get().rules),
      });
      unsubscribe = session.subscribe({
        onEvents: receive,
        onConnection: (connection) => set({ connection }),
      });
      await storage.setItem(JOIN_CODE_KEY, round.joinCode);
      return 'joined';
    };

    const send = (action: (session: RoundSession) => Promise<SendResult>): Promise<SendResult> =>
      session ? action(session) : Promise.resolve({ ok: false, reason: 'unreachable' });

    return {
      ...noRound,
      joinStatus: 'idle',
      connection: 'offline',
      rules: options.rules,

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
        // The saved round is gone: start over at Join.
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

      async setEnteredRound(entered) {
        const code = get().joinCode;
        if (!code) return;
        set({ enteredRound: entered });
        if (entered) await storage.setItem(ENTERED_KEY, code);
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
      redeemCoupon: () => send((s) => s.redeemCoupon()),

      async loadScoreField() {
        const s = session;
        if (!s || get().scoreField) return;
        const field = await s.scoreField().catch(() => null);
        if (s === session && field) set({ scoreField: field });
      },

      setRules(rules) {
        const { round, events } = get();
        set({ rules, game: derive(round, events, rules) });
      },
    };
  });
}

/**
 * Adds incoming events to the log: ordered by `seq`, each `seq` once (the first copy wins).
 * Returns the same array when nothing is new.
 */
export function mergeEvents(
  events: readonly RoundEvent[],
  incoming: readonly RoundEvent[],
): RoundEvent[] {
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
