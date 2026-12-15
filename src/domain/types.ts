export type BallId = string;

export interface Hole {
  number: number;
  par: number;
}

export type CourseId = string;

export interface Course {
  /** Where the venue has more than one (PAR): sensor events name it. */
  id?: CourseId;
  holes: readonly Hole[];
}

export interface Ball {
  id: BallId;
  /** The player's name until somebody types one. */
  colorName: string;
}

export interface Round {
  joinCode: string;
  /** Played until a ball lands on a tee of another of `courses`. */
  course: Course;
  /** The venue's courses (PAR), each with its own card; none where it has one. */
  courses?: readonly Course[];
  /** 2–6 balls in group order. */
  balls: readonly Ball[];
}

export interface GameRules {
  /** Strokes after which a ball counts as finished on a hole. */
  strokeCap: number;
}

// Events: raw sensor and phone events, nothing derived (contract in docs/DECISIONS.md).

/** `seq`: the event's place in the round log. The app orders by it and drops repeats. */
// OPEN: Event order and duplicates
interface EventBase {
  seq: number;
}

/** `course`: the sensor's course, where the venue has more than one. */
interface SensorBase extends EventBase {
  hole: number;
  ball: BallId;
  course?: CourseId;
}

/** On another course's tee, it moves the round to that course. */
export interface BallAtTeeEvent extends SensorBase {
  type: 'ballAtTee';
}

export interface StrokeEvent extends SensorBase {
  type: 'stroke';
}

export interface BallHoledEvent extends SensorBase {
  type: 'ballHoled';
}

/** At least 1 on a hole the ball is done with; 0 only while it is still playing the hole. */
export interface ScoreFixedEvent extends EventBase {
  type: 'scoreFixed';
  hole: number;
  ball: BallId;
  strokes: number;
}

export interface PlayerJoinedEvent extends EventBase {
  type: 'playerJoined';
  ball: BallId;
}

export interface PlayerReleasedEvent extends EventBase {
  type: 'playerReleased';
  ball: BallId;
}

/** An empty name goes back to the ball's colour. */
export interface PlayerNamedEvent extends EventBase {
  type: 'playerNamed';
  ball: BallId;
  name: string;
}

export interface RoundEndedEvent extends EventBase {
  type: 'roundEnded';
}

/** The coupon belongs to the round: any phone may redeem it; only the first counts. */
export interface CouponRedeemedEvent extends EventBase {
  type: 'couponRedeemed';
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
  | CouponRedeemedEvent;

// Game state: what every phone derives from the events.

export interface Player {
  ball: BallId;
  /** The typed name, or the ball's colour name. */
  name: string;
  named: boolean;
  /** Otherwise it is an open seat. */
  claimed: boolean;
}

/** `left`: turned up at a later tee without holing. */
export type HoleFinish = 'holed' | 'capped' | 'left';

export interface HoleScore {
  hole: number;
  par: number;
  strokes: number;
  /** What the sensors counted, before any fix. */
  sensed: number;
  finish: HoleFinish | null;
  /** The hole is done and has strokes. */
  counted: boolean;
  holeInOne: boolean;
  /** A phone changed it from what the sensors counted. */
  fixed: boolean;
}

export interface BallScore {
  ball: BallId;
  holes: HoleScore[];
  total: number;
  vsPar: number;
  holesPlayed: number;
  /** Per course hole; a hole that does not count keeps the one before. */
  running: RunningScore[];
}

export interface RunningScore {
  total: number;
  vsPar: number;
}

export interface RankEntry {
  ball: BallId;
  /** Tied balls share a rank (1, 1, 3). */
  rank: number;
  total: number;
  vsPar: number;
}

export interface HoleInOne {
  ball: BallId;
  hole: number;
}

/** Earned by the first sensor hole in one; stays given if a fix later takes it back. */
export interface Coupon {
  ball: BallId;
  hole: number;
  redeemed: boolean;
}

export type RoundStatus = 'notStarted' | 'playing' | 'ended';

export interface GameState {
  status: RoundStatus;
  players: Player[];
  /** `null` unless the round is playing. */
  currentHole: number | null;
  /**
   * Who is up: the ball in play, or the one the app waits for (`activeOnTee` false). `null` unless
   * the round is playing.
   */
  activeBall: BallId | null;
  /** The up ball is on the tee or has stroked: its turn has begun. */
  // OPEN: Waiting for the ball (false shows who's up with an empty spot)
  activeOnTee: boolean;
  /** The rest of the suggested order on the current hole. */
  upNext: BallId[];
  /** The order the balls play the current hole (the last hole once ended). */
  turnOrder: BallId[];
  scores: BallScore[];
  ranking: RankEntry[];
  /** Over only the holes every ball is done with. */
  settledRanking: RankEntry[];
  /** Only those that still stand: a fix away from 1 takes one back. */
  holesInOne: HoleInOne[];
  coupon: Coupon | null;
  /** `roundEnded` has come: the desk has the balls back, or closed the round by hand. */
  ballsReturned: boolean;
}

/** Players per total on this course at the venue over the last `days` days. */
export interface ScoreField {
  days: number;
  /** A total nobody had may be left out; unordered. */
  totals: readonly { strokes: number; players: number }[];
}
