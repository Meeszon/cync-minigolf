// The round service: how the app reaches a round. The simulator implements it now; a multi-phone
// relay implements the same interface later. Transport (sockets, HTTP, retries) stays behind it.
//
// The service only hands out raw events (each with its `seq`) and the round they belong to. The
// app derives the turn, scores and ranking itself with `gameState` (src/domain).

import type { BallId, Round, RoundEvent, ScoreField } from '@/domain';

/**
 * Identifies one phone across relaunches. The app makes one up once and keeps it.
 */
export type PhoneId = string;

export type JoinResult =
  | {
      ok: true;
      session: RoundSession;
      /** The ball this phone claimed earlier in the round, so a relaunch keeps it. */
      claimedBall: BallId | null;
    }
  | {
      ok: false;
      /**
       * - wrongCode: no round has this join code (the Join screen shakes).
       * - unreachable: the service could not be reached; try again.
       */
      reason: 'wrongCode' | 'unreachable';
    };

/**
 * Why the service turned down something a phone sent:
 * - ballTaken: another phone claimed that ball.
 * - alreadyClaimed: this phone already claimed another ball (one player per phone).
 * - notYourBall: the ball is claimed by another phone, so only that player names or releases it.
 * - invalid: an unknown ball or hole, or a score that is not a whole number of at least 0.
 * - noCoupon: no hole in one has earned the round its coupon yet.
 * - alreadyRedeemed: a phone has used the round's coupon already (once per round).
 * - unreachable: the service could not be reached; try again.
 */
export type SendRejection =
  | 'ballTaken'
  | 'alreadyClaimed'
  | 'notYourBall'
  | 'invalid'
  | 'noCoupon'
  | 'alreadyRedeemed'
  | 'unreachable';

export type SendResult = { ok: true } | { ok: false; reason: SendRejection };

/** connected: events arrive live. reconnecting: the link dropped; events resume after it. */
export type ConnectionStatus = 'connected' | 'reconnecting';

export interface RoundListener {
  /**
   * New events. On subscribe the service first sends every event so far. An event may arrive
   * more than once or out of order: order by `seq` and drop a repeated one.
   */
  onEvents(events: readonly RoundEvent[]): void;
  onConnection?(status: ConnectionStatus): void;
}

export interface RoundService {
  /**
   * Joins the round with this join code, as this phone. Joining again with the same phone (after
   * a relaunch) resumes: the phone keeps the ball it claimed.
   */
  join(code: string, phone: PhoneId): Promise<JoinResult>;
}

/** One phone's link to one round. */
export interface RoundSession {
  readonly round: Round;
  /** Returns the unsubscribe function. */
  subscribe(listener: RoundListener): () => void;
  /** Pick your ball: this phone's player takes the ball. Becomes `playerJoined`. */
  claimBall(ball: BallId): Promise<SendResult>;
  /**
   * Back from Your name: this phone lets go of the ball it claimed, which is an open seat again.
   * Only the phone holding it may release it; releasing a ball nobody holds does nothing. Becomes
   * `playerReleased`.
   */
  releaseBall(ball: BallId): Promise<SendResult>;
  /** Names a ball's player: this phone's own ball or an open seat. Becomes `playerNamed`. */
  nameBall(ball: BallId, name: string): Promise<SendResult>;
  /**
   * Fix a score: any phone, any ball. Becomes `scoreFixed`. 0 goes out too; the game takes it
   * only while the ball is still playing that hole (`gameState`), so the service need not know.
   */
  fixScore(hole: number, ball: BallId, strokes: number): Promise<SendResult>;
  /**
   * Uses the round's coupon (Order's checkout, M2). It belongs to the round: any phone may, once.
   * The service turns down a second use, or one before a hole in one earned it. Becomes
   * `couponRedeemed`.
   */
  redeemCoupon(): Promise<SendResult>;
  /** Players per total on this course lately (the leaderboard); null when it cannot be had. */
  scoreField(): Promise<ScoreField | null>;
  /** Stops listening. The phone stays in the round and can join again. */
  close(): void;
}
