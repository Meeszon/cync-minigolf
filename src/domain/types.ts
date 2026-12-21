import type { VenueId } from '@/venue/types';

export type BallId = string;

interface Hole {
  number: number;
  par: number;
}

export type CourseId = string;

export interface Course {
  id?: CourseId;
  holes: readonly Hole[];
}

export interface Ball {
  id: BallId;
  colorName: string;
}

export interface Round {
  id: string;
  joinCode: string;
  venue: VenueId;
  dayPass: boolean;
  course: Course;
  courses?: readonly Course[];
  balls: readonly Ball[];
}

export interface GameRules {
  strokeCap: number;
}

// OPEN: Event order and duplicates
interface EventBase {
  seq: number;
}

interface SensorBase extends EventBase {
  hole: number;
  ball: BallId;
  course?: CourseId;
}

export interface BallAtTeeEvent extends SensorBase {
  type: 'ballAtTee';
}

export interface StrokeEvent extends SensorBase {
  type: 'stroke';
}

export interface BallHoledEvent extends SensorBase {
  type: 'ballHoled';
}

interface ScoreFixedEvent extends EventBase {
  type: 'scoreFixed';
  hole: number;
  ball: BallId;
  strokes: number;
}

interface PlayerJoinedEvent extends EventBase {
  type: 'playerJoined';
  ball: BallId;
}

interface PlayerReleasedEvent extends EventBase {
  type: 'playerReleased';
  ball: BallId;
}

interface PlayerNamedEvent extends EventBase {
  type: 'playerNamed';
  ball: BallId;
  name: string;
}

interface RoundEndedEvent extends EventBase {
  type: 'roundEnded';
}

interface CouponRedeemedEvent extends EventBase {
  type: 'couponRedeemed';
  coupons: readonly CouponId[];
}

interface NextRoundStartedEvent extends EventBase {
  type: 'nextRoundStarted';
  round: string;
}

export type RoundEvent =
  | BallAtTeeEvent
  | StrokeEvent
  | BallHoledEvent
  | ScoreFixedEvent
  | PlayerJoinedEvent
  | PlayerReleasedEvent
  | PlayerNamedEvent
  | RoundEndedEvent
  | CouponRedeemedEvent
  | NextRoundStartedEvent;

export interface Player {
  ball: BallId;
  name: string;
  named: boolean;
  claimed: boolean;
}

export type HoleFinish = 'holed' | 'left';

export interface HoleScore {
  hole: number;
  par: number;
  strokes: number;
  sensed: number;
  finish: HoleFinish | null;
  counted: boolean;
  holeInOne: boolean;
  fixed: boolean;
}

export interface BallScore {
  ball: BallId;
  holes: HoleScore[];
  total: number;
  vsPar: number;
  holesPlayed: number;
  running: RunningScore[];
}

export interface RunningScore {
  total: number;
  vsPar: number;
}

export interface RankEntry {
  ball: BallId;
  rank: number;
  total: number;
  vsPar: number;
}

export interface HoleInOne {
  ball: BallId;
  hole: number;
}

export type CouponId = string;

export interface Coupon {
  id: CouponId;
  ball: BallId;
  hole: number;
  redeemed: boolean;
}

type RoundStatus = 'notStarted' | 'playing' | 'ended';

export interface GameState {
  status: RoundStatus;
  players: Player[];
  currentHole: number | null;
  activeBall: BallId | null;
  activeOnTee: boolean;
  upNext: BallId[];
  turnOrder: BallId[];
  scores: BallScore[];
  ranking: RankEntry[];
  settledRanking: RankEntry[];
  holesInOne: HoleInOne[];
  coupons: Coupon[];
  ballsReturned: boolean;
}

export interface ScoreField {
  days: number;
  totals: readonly { strokes: number; players: number }[];
}
