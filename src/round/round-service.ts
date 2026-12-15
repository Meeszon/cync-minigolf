// How the app reaches a round: raw events only; the app derives state with `gameState`.

import type { BallId, CourseId, Round, RoundEvent, ScoreField } from '@/domain';

/** Made up once by the app and kept across relaunches. */
export type PhoneId = string;

export type JoinResult =
  | {
      ok: true;
      session: RoundSession;
      /** Claimed earlier in the round, so a relaunch keeps it. */
      claimedBall: BallId | null;
    }
  | {
      ok: false;
      reason: 'wrongCode' | 'unreachable';
    };

/**
 * alreadyClaimed: this phone holds another ball (one player per phone). notYourBall: another phone
 * holds it. invalid: unknown ball or hole, or a score that is not a whole number >= 0.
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

export type ConnectionStatus = 'connected' | 'reconnecting';

export interface RoundListener {
  /** On subscribe, every event so far first. May repeat or arrive out of order: sort by `seq`. */
  onEvents(events: readonly RoundEvent[]): void;
  /**
   * The session retries with backoff on its own while reconnecting; once back, the events missed
   * arrive before `connected`.
   */
  onConnection?(status: ConnectionStatus): void;
}

export interface RoundService {
  /** Joining again with the same phone resumes: it keeps the ball it claimed. */
  join(code: string, phone: PhoneId): Promise<JoinResult>;
}

export interface RoundSession {
  readonly round: Round;
  subscribe(listener: RoundListener): () => void;
  claimBall(ball: BallId): Promise<SendResult>;
  /** Only the phone holding the ball may release it; releasing an unheld ball does nothing. */
  releaseBall(ball: BallId): Promise<SendResult>;
  /** This phone's own ball or an open seat. */
  nameBall(ball: BallId, name: string): Promise<SendResult>;
  /** Any phone, any ball. 0 is sent as is: `gameState` decides whether it applies. */
  fixScore(hole: number, ball: BallId, strokes: number): Promise<SendResult>;
  /** Any phone, once per round, and only after a hole in one earned it. */
  redeemCoupon(): Promise<SendResult>;
  /** On `course`, the round's own without; null when it cannot be had. */
  scoreField(course?: CourseId): Promise<ScoreField | null>;
  /** The phone stays in the round and can join again. */
  close(): void;
}
