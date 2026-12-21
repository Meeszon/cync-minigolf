import type { BallId, CouponId, CourseId, Round, RoundEvent, ScoreField } from '@/domain';

export type PhoneId = string;

interface Joined {
  ok: true;
  session: RoundSession;
  claimedBall: BallId | null;
}

export type JoinResult = Joined | { ok: false; reason: 'wrongCode' | 'unreachable' };

export type NextRoundResult = Joined | { ok: false; reason: 'invalid' | 'unreachable' };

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
  // Every event so far first; events may repeat or come out of order (sort by `seq`).
  onEvents(events: readonly RoundEvent[]): void;
  // Retries on its own while reconnecting; missed events arrive before `connected`.
  onConnection?(status: ConnectionStatus): void;
}

export interface RoundService {
  join(code: string, phone: PhoneId): Promise<JoinResult>;
  // OPEN: Coupon after the round
  redeemCoupon(coupons: readonly CouponId[]): Promise<SendResult>;
}

export interface RoundSession {
  readonly round: Round;
  subscribe(listener: RoundListener): () => void;
  claimBall(ball: BallId): Promise<SendResult>;
  releaseBall(ball: BallId): Promise<SendResult>;
  nameBall(ball: BallId, name: string): Promise<SendResult>;
  fixScore(hole: number, ball: BallId, strokes: number): Promise<SendResult>;
  scoreField(course?: CourseId): Promise<ScoreField | null>;
  // OPEN: Next round before the round is over
  nextRound(): Promise<NextRoundResult>;
  close(): void;
}
