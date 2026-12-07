// The domain core: the words from docs/CONTEXT.md as types. Pure TypeScript, no React.

/** Identifies one physical ball. Stable for the whole round. */
export type BallId = string;

/** One hole of the course. `number` is what players see (1, 2, …). */
export interface Hole {
  number: number;
  par: number;
}

/** The holes of the venue, in the order they are played. */
export interface Course {
  holes: readonly Hole[];
}

/** One physical, coloured ball. Strokes are counted per ball. */
export interface Ball {
  id: BallId;
  /** The colour's name, e.g. "Red". It is the player's name until somebody types one. */
  colorName: string;
}

/** One game: one group, one receipt, one course. */
export interface Round {
  /** The 4-digit join code from the receipt. */
  joinCode: string;
  course: Course;
  /**
   * The round's 2–6 balls in group order. Hole 1 goes round in this order; later holes keep the
   * order the balls first played hole 1 in.
   */
  balls: readonly Ball[];
}

/** The rules the game needs from the venue. `VenueRules` satisfies this. */
export interface GameRules {
  /** Strokes after which a ball counts as finished on a hole. */
  strokeCap: number;
}

// ---------------------------------------------------------------------------------------------
// Events: the contract in docs/DECISIONS.md. Raw sensor and phone events, nothing derived.

/**
 * Every event carries `seq`: its place in the round's log, given by the round service. The app
 * orders events by it and drops a second event with the same `seq`.
 * OPEN: Event order and duplicates
 */
interface EventBase {
  seq: number;
}

/** The tee sensor saw a ball arrive: the ball is now on this hole. */
export interface BallAtTeeEvent extends EventBase {
  type: 'ballAtTee';
  hole: number;
  ball: BallId;
}

/** The ball sensor counted a stroke. */
export interface StrokeEvent extends EventBase {
  type: 'stroke';
  hole: number;
  ball: BallId;
}

/** The cup sensor saw the ball go in. */
export interface BallHoledEvent extends EventBase {
  type: 'ballHoled';
  hole: number;
  ball: BallId;
}

/**
 * A phone fixed a score (Fix a score): the ball's strokes on the hole are now `strokes`. At least 1
 * on a hole the ball is done with; 0 is allowed while it is still playing the hole.
 */
export interface ScoreFixedEvent extends EventBase {
  type: 'scoreFixed';
  hole: number;
  ball: BallId;
  strokes: number;
}

/** A phone claimed the ball for its player (Pick your ball). */
export interface PlayerJoinedEvent extends EventBase {
  type: 'playerJoined';
  ball: BallId;
}

/**
 * The phone that claimed the ball let go of it (Back from Your name, before the player went on):
 * it is an open seat again, called by its colour.
 */
export interface PlayerReleasedEvent extends EventBase {
  type: 'playerReleased';
  ball: BallId;
}

/** A phone named the ball's player. An empty name goes back to the ball's colour. */
export interface PlayerNamedEvent extends EventBase {
  type: 'playerNamed';
  ball: BallId;
  name: string;
}

/** The round service ended the round. */
export interface RoundEndedEvent extends EventBase {
  type: 'roundEnded';
}

/**
 * A phone used the round's coupon (Order's checkout, M2; the dev panel stands in for it). The
 * coupon belongs to the round, so any phone may; only the first redemption counts.
 */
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

// ---------------------------------------------------------------------------------------------
// Game state: what every phone derives from the events.

/** The person playing a ball. One per ball. */
export interface Player {
  ball: BallId;
  /** The typed name, or the ball's colour name if nobody typed one. */
  name: string;
  /** Somebody typed a name. */
  named: boolean;
  /** A phone claimed this ball. Otherwise it is an open seat. */
  claimed: boolean;
}

/**
 * How a ball is done with a hole:
 * - holed: in the cup.
 * - capped: reached the stroke cap without holing.
 * - left: turned up at a later tee without holing (an unfinished hole).
 * `null` while the ball is still playing the hole or has not reached it.
 */
export type HoleFinish = 'holed' | 'capped' | 'left';

export interface HoleScore {
  hole: number;
  par: number;
  strokes: number;
  finish: HoleFinish | null;
  /** Counts in the total and vs par: the hole is done and has strokes. */
  counted: boolean;
  holeInOne: boolean;
  /** A phone fixed this score. */
  fixed: boolean;
}

export interface BallScore {
  ball: BallId;
  /** One per course hole, in course order. */
  holes: HoleScore[];
  /** Strokes over the counted holes. */
  total: number;
  /** Strokes minus par over the counted holes. */
  vsPar: number;
  /** How many holes count. */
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
  /** 1 is best. Tied balls share a rank (1, 1, 3). */
  rank: number;
  total: number;
  vsPar: number;
}

export interface HoleInOne {
  ball: BallId;
  hole: number;
}

/**
 * The round's free-drink coupon (CONTEXT: Coupon). The first hole in one the sensors made earns it;
 * it stays given even if a fix later takes that hole in one back. Whether a venue shows it at all
 * is the venue's feature, not the game's.
 */
export interface Coupon {
  /** The ball and hole of the hole in one that earned it. */
  ball: BallId;
  hole: number;
  /** A phone has used it (once per round). */
  redeemed: boolean;
}

export type RoundStatus = 'notStarted' | 'playing' | 'ended';

export interface GameState {
  status: RoundStatus;
  /** In the group's turn order. */
  players: Player[];
  /** The hole the active ball is on. `null` unless the round is playing. */
  currentHole: number | null;
  /** Whose turn it is. `null` unless the round is playing. */
  activeBall: BallId | null;
  /** The balls still to play the current hole after the active ball, in turn order. */
  upNext: BallId[];
  /**
   * Every ball in the order it plays the current hole: hole 1 in group order, later holes in the
   * order the balls first played hole 1 (those that never did after them, in group order). Once
   * the round has ended, the order of the last hole played. Group order before the round.
   */
  turnOrder: BallId[];
  /** In the group's turn order. */
  scores: BallScore[];
  /** Best first. */
  ranking: RankEntry[];
  /**
   * Best first, over only the holes every ball is done with (Scores' places): a ball that has
   * played the current hole is not ranked on it until the others have too.
   */
  settledRanking: RankEntry[];
  /** In the order they happened (only those that still stand: a fix away from 1 takes one back). */
  holesInOne: HoleInOne[];
  /** Earned by the round's first hole in one; null until then. */
  coupon: Coupon | null;
}

// ---------------------------------------------------------------------------------------------
/** Players per total on this course at the venue over the last `days` days. */
export interface ScoreField {
  /** How far back it reaches (30: "the last 30 days"). */
  days: number;
  /** Players per total. A total nobody had may be left out; the order does not matter. */
  totals: readonly { strokes: number; players: number }[];
}
