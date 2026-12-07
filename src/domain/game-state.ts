import type {
  BallId,
  BallScore,
  Coupon,
  GameRules,
  GameState,
  HoleFinish,
  HoleInOne,
  HoleScore,
  Player,
  RankEntry,
  Round,
  RoundEvent,
  RunningScore,
} from './types';

/** What the fold keeps per ball per hole. */
interface HoleTrack {
  strokes: number;
  /** Holed or capped. "Left" is not stored: it follows from the ball being further on. */
  finish: 'holed' | 'capped' | null;
  /** The cup sensor saw the ball go in on its first stroke. */
  holedFirstStroke: boolean;
  /** The `seq` of the holing, to put holes in one in order. */
  holedSeq: number;
  fixed: boolean;
}

interface BallTrack {
  /** The index of the furthest hole the ball has been seen on; -1 before it has been seen. */
  furthest: number;
  holes: HoleTrack[];
}

interface Fold {
  started: boolean;
  endedByService: boolean;
  balls: Map<BallId, BallTrack>;
  players: Map<BallId, Player>;
  /** The last ball a sensor saw stroke, and the hole it was on. */
  lastStroke: { ball: BallId; hole: number } | null;
  /** Per hole index: the last ball that became done with it. The turn goes on from there. */
  lastDone: (BallId | null)[];
  /** The balls in the order they first played hole 1. This sets the turn order on later holes. */
  firstHoleOrder: BallId[];
  /** The round's coupon, from the first holing on a first stroke. Never taken back. */
  coupon: Coupon | null;
}

/**
 * The game state of a round: a pure fold over its events. Give it every event of the round, in any
 * order; it sorts them by `seq` and applies each `seq` once.
 */
export function gameState(
  round: Round,
  events: readonly RoundEvent[],
  rules: GameRules,
): GameState {
  const holes = round.course.holes;
  const order = round.balls.map((b) => b.id);
  const fold: Fold = {
    started: false,
    endedByService: false,
    balls: new Map(
      round.balls.map((b) => [
        b.id,
        {
          furthest: -1,
          holes: holes.map(() => ({
            strokes: 0,
            finish: null,
            holedFirstStroke: false,
            holedSeq: 0,
            fixed: false,
          })),
        },
      ]),
    ),
    players: new Map(
      round.balls.map((b) => [
        b.id,
        { ball: b.id, name: b.colorName, named: false, claimed: false },
      ]),
    ),
    lastStroke: null,
    lastDone: holes.map(() => null),
    firstHoleOrder: [],
    coupon: null,
  };
  const holeIndex = new Map(holes.map((h, i) => [h.number, i]));
  const lastIndex = holes.length - 1;

  const finishOf = (track: BallTrack, i: number): HoleFinish | null =>
    track.holes[i].finish ?? (i < track.furthest ? 'left' : null);
  const isDone = (ball: BallId, i: number) => finishOf(fold.balls.get(ball)!, i) !== null;
  const isEnded = () =>
    fold.endedByService ||
    (fold.started && order.length > 0 && order.every((ball) => isDone(ball, lastIndex)));

  /** The ball is now on hole `i`. Holes it skips past without finishing are left. */
  const moveTo = (ball: BallId, track: BallTrack, i: number) => {
    // Any sensor event starts the round, not only the first tee.
    fold.started = true;
    for (let skipped = Math.max(track.furthest, 0); skipped < i; skipped++) {
      if (track.holes[skipped].finish === null) fold.lastDone[skipped] = ball;
    }
    track.furthest = Math.max(track.furthest, i);
  };

  /** The ball reached the cap on hole `i` without holing: it is finished there. */
  const capIfReached = (ball: BallId, hole: HoleTrack, i: number) => {
    // OPEN: Cap reached
    if (hole.finish === null && hole.strokes >= rules.strokeCap) {
      hole.finish = 'capped';
      fold.lastDone[i] = ball;
    }
  };

  for (const event of normalize(events)) {
    if (event.type === 'roundEnded') {
      // The round service ends the round when the balls are returned, or the desk ends it.
      fold.endedByService = true;
      continue;
    }
    if (event.type === 'couponRedeemed') {
      // Once per round, by any phone; a redemption before there is a coupon does nothing.
      if (fold.coupon) fold.coupon.redeemed = true;
      continue;
    }

    const player = fold.players.get(event.ball);
    const track = fold.balls.get(event.ball);
    if (!player || !track) continue;

    if (event.type === 'playerJoined') {
      player.claimed = true;
      continue;
    }
    if (event.type === 'playerReleased') {
      // An open seat again, by its colour.
      player.claimed = false;
      player.named = false;
      player.name = round.balls.find((b) => b.id === event.ball)!.colorName;
      continue;
    }
    if (event.type === 'playerNamed') {
      // Who may name which ball (claimed ball vs open seat) is for the round service to check.
      const name = event.name.trim();
      player.named = name !== '';
      player.name = name || round.balls.find((b) => b.id === event.ball)!.colorName;
      continue;
    }

    const i = holeIndex.get(event.hole);
    if (i === undefined) continue;
    const hole = track.holes[i];

    if (event.type === 'scoreFixed') {
      // 0 only while the ball is still playing the hole (a stroke counted by mistake); a hole it
      // is done with keeps at least 1.
      const playing = i === track.furthest && finishOf(track, i) === null;
      const valid = Number.isInteger(event.strokes) && event.strokes >= (playing ? 0 : 1);
      if (!valid || i > track.furthest) continue;
      // OPEN: Cap reached (a fix is held to the cap)
      hole.strokes = Math.min(event.strokes, rules.strokeCap);
      hole.fixed = true;
      capIfReached(event.ball, hole, i);
      continue;
    }

    // Sensor events: none after the end, none for a hole the ball has moved past.
    if (isEnded() || i < track.furthest) continue;
    moveTo(event.ball, track, i);
    if (i === 0 && event.type !== 'ballAtTee' && !fold.firstHoleOrder.includes(event.ball)) {
      fold.firstHoleOrder.push(event.ball);
    }

    if (event.type === 'stroke') {
      // OPEN: Cap reached (strokes past the cap are not counted)
      if (hole.finish !== null) continue;
      hole.strokes += 1;
      fold.lastStroke = { ball: event.ball, hole: i };
      capIfReached(event.ball, hole, i);
    } else if (event.type === 'ballHoled') {
      if (hole.finish === 'holed') continue;
      if (hole.finish === null) {
        // It counts as one stroke, and so as a hole in one.
        hole.strokes = Math.max(hole.strokes, 1);
        hole.holedFirstStroke = hole.strokes === 1;
        fold.lastDone[i] = event.ball;
        // The first hole in one earns the round its coupon, and a fix later does not take it back.
        if (hole.holedFirstStroke && !fold.coupon) {
          fold.coupon = { ball: event.ball, hole: event.hole, redeemed: false };
        }
      }
      hole.finish = 'holed';
      hole.holedSeq = event.seq;
    }
  }

  // Scores.
  const holesInOneBySeq: (HoleInOne & { seq: number })[] = [];
  const scores: BallScore[] = order.map((ball) => {
    const track = fold.balls.get(ball)!;
    const holeScores: HoleScore[] = holes.map((h, i) => {
      const t = track.holes[i];
      const finish = finishOf(track, i);
      // Only the sensors make one; a fix away from 1 undoes it.
      const holeInOne = t.finish === 'holed' && t.holedFirstStroke && t.strokes === 1;
      if (holeInOne) holesInOneBySeq.push({ ball, hole: h.number, seq: t.holedSeq });
      return {
        hole: h.number,
        par: h.par,
        strokes: t.strokes,
        finish,
        // A hole left with no strokes does not count.
        counted: finish !== null && t.strokes > 0,
        holeInOne,
        fixed: t.fixed,
      };
    });
    const counted = holeScores.filter((h) => h.counted);
    const total = counted.reduce((sum, h) => sum + h.strokes, 0);
    const par = counted.reduce((sum, h) => sum + h.par, 0);
    return {
      ball,
      holes: holeScores,
      total,
      vsPar: total - par,
      holesPlayed: counted.length,
      running: runningOf(holeScores),
    };
  });
  const holesInOne = holesInOneBySeq
    .sort((a, b) => a.seq - b.seq)
    .map(({ ball, hole }) => ({ ball, hole }));

  // Turn.
  const status = isEnded() ? 'ended' : fold.started ? 'playing' : 'notStarted';
  let currentHole: number | null = null;
  let activeBall: BallId | null = null;
  let upNext: BallId[] = [];
  /**
   * Hole 1 goes round in group order. Every later hole keeps the order the balls first played
   * hole 1 in; balls that never played it follow, in group order.
   */
  const laterOrder = [
    ...fold.firstHoleOrder,
    ...order.filter((ball) => !fold.firstHoleOrder.includes(ball)),
  ];
  let turnOrder: BallId[] = [...order];
  if (status === 'ended') {
    // The order of the last hole played, so a list in turn order stays as it was.
    const furthest = Math.max(...order.map((ball) => fold.balls.get(ball)!.furthest));
    if (furthest > 0) turnOrder = laterOrder;
  }
  if (status === 'playing') {
    /** The hole index each ball plays next. */
    const nextHole = (ball: BallId) => {
      const { furthest } = fold.balls.get(ball)!;
      if (furthest < 0) return 0;
      return isDone(ball, furthest) ? furthest + 1 : furthest;
    };
    /** The balls still to play hole `i`, in turn order, starting after `after`. */
    const toPlay = (i: number, after: BallId | null) => {
      const turnOrder = i === 0 ? order : laterOrder;
      const start = after === null ? 0 : turnOrder.indexOf(after) + 1;
      const rotated = [...turnOrder.slice(start), ...turnOrder.slice(0, start)];
      return rotated.filter((ball) => nextHole(ball) === i);
    };

    let activeIndex: number;
    const last = fold.lastStroke;
    if (last && !isDone(last.ball, last.hole)) {
      // The sensor decides: the ball that stroked last plays on until it is done.
      activeIndex = last.hole;
      activeBall = last.ball;
    } else {
      // The group is on the earliest hole a ball still has to play.
      activeIndex = Math.min(...order.map(nextHole));
      activeBall = toPlay(activeIndex, fold.lastDone[activeIndex] ?? null)[0] ?? null;
    }
    if (activeBall !== null && activeIndex <= lastIndex) {
      currentHole = holes[activeIndex].number;
      turnOrder = activeIndex === 0 ? [...order] : laterOrder;
      upNext = toPlay(activeIndex, activeBall).filter((ball) => ball !== activeBall);
    } else {
      activeBall = null;
    }
  }

  return {
    status,
    players: order.map((ball) => ({ ...fold.players.get(ball)! })),
    currentHole,
    activeBall,
    upNext,
    turnOrder,
    scores,
    ranking: rank(scores),
    settledRanking: rank(settledScores(scores)),
    holesInOne,
    coupon: fold.coupon && { ...fold.coupon },
  };
}

/**
 * The scores over the holes every ball is done with only. A ball still to play a hole has not got
 * its strokes there yet, so going last on a hole never puts anyone ahead.
 */
function settledScores(scores: readonly BallScore[]): BallScore[] {
  const settled = (i: number) => scores.every((score) => score.holes[i]?.finish != null);
  return scores.map((score) => {
    const counted = score.holes.filter((h, i) => h.counted && settled(i));
    const total = counted.reduce((sum, h) => sum + h.strokes, 0);
    const par = counted.reduce((sum, h) => sum + h.par, 0);
    return { ...score, total, vsPar: total - par, holesPlayed: counted.length };
  });
}

/** The total and vs par after each hole, over the counted holes so far. */
function runningOf(holes: readonly HoleScore[]): RunningScore[] {
  let total = 0;
  let vsPar = 0;
  return holes.map((h) => {
    if (h.counted) {
      total += h.strokes;
      vsPar += h.strokes - h.par;
    }
    return { total, vsPar };
  });
}

/** Sorted by `seq`, each `seq` once (the first copy wins). */
function normalize(events: readonly RoundEvent[]): RoundEvent[] {
  const seen = new Set<number>();
  return [...events]
    .sort((a, b) => a.seq - b.seq)
    .filter((event) => {
      if (seen.has(event.seq)) return false;
      seen.add(event.seq);
      return true;
    });
}

/**
 * Best vs par first. Tied balls share a rank and the next rank skips (1, 1, 3); among tied balls
 * the group order holds.
 * Ties are just ties: there is no tie-break.
 */
function rank(scores: readonly BallScore[]): RankEntry[] {
  const sorted = [...scores].sort((a, b) => a.vsPar - b.vsPar);
  return sorted.map((score, i) => {
    const firstTied = sorted.findIndex((other) => other.vsPar === score.vsPar);
    return { ball: score.ball, rank: firstTied + 1, total: score.total, vsPar: score.vsPar };
  });
}
