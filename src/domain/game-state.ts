import type {
  BallId,
  BallScore,
  Coupon,
  CourseId,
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
import { cardEvents, courseInPlay } from './courses';

interface HoleTrack {
  strokes: number;
  sensed: number;
  /** "Left" is not stored: it follows from the ball being further on. */
  finish: 'holed' | 'capped' | null;
  holedFirstStroke: boolean;
  holedSeq: number;
  fixed: boolean;
  /** Put on the tee, or seen stroking here. */
  placed: boolean;
}

interface BallTrack {
  /** -1 before the ball has been seen. */
  furthest: number;
  holes: HoleTrack[];
}

interface Fold {
  started: boolean;
  endedByService: boolean;
  balls: Map<BallId, BallTrack>;
  players: Map<BallId, Player>;
  lastStroke: { ball: BallId; hole: number } | null;
  /** Per hole index: the last ball done with it. The turn goes on from there. */
  lastDone: (BallId | null)[];
  /** Per hole index: the ball whose turn it is there; it stays until it is done. */
  inPlay: (BallId | null)[];
  /** Sets the turn order on later holes. */
  firstHoleOrder: BallId[];
  /** Never taken back. */
  coupon: Coupon | null;
}

/**
 * A pure fold over every event of the round, in any order; each `seq` applies once. With several
 * courses, the card of the course in play (`courseInPlay`), or of `on`; each keeps its own card.
 */
export function gameState(
  round: Round,
  events: readonly RoundEvent[],
  rules: GameRules,
  on?: CourseId,
): GameState {
  const courses = round.courses ?? [];
  if (courses.length < 2) return cardState(round, events, rules);
  const sorted = normalize(events);
  const id = on ?? courseInPlay(round, sorted).id;
  const cards = courses.map((c) => {
    const onCard = cardEvents(round, sorted, c.id!);
    return { onCard, game: cardState({ ...round, course: c }, onCard, rules) };
  });
  const game =
    cards[courses.findIndex((c) => c.id === id)]?.game ?? cardState(round, sorted, rules);
  // A coupon earned on another card stays given: the first earned wins.
  const earned = cards
    .filter((card) => card.game.coupon)
    .map(({ game: { coupon }, onCard }) => ({
      coupon: coupon!,
      seq: onCard.find(
        (e) => e.type === 'ballHoled' && e.ball === coupon!.ball && e.hole === coupon!.hole,
      )!.seq,
    }))
    .sort((a, b) => a.seq - b.seq)[0];
  return { ...game, coupon: earned?.coupon ?? null };
}

function cardState(round: Round, events: readonly RoundEvent[], rules: GameRules): GameState {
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
            sensed: 0,
            finish: null,
            holedFirstStroke: false,
            holedSeq: 0,
            fixed: false,
            placed: false,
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
    inPlay: holes.map(() => null),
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

  const nextHole = (ball: BallId) => {
    const { furthest } = fold.balls.get(ball)!;
    if (furthest < 0) return 0;
    return isDone(ball, furthest) ? furthest + 1 : furthest;
  };
  /** The earliest hole a ball still has to play. */
  const groupHole = () => Math.min(...order.map(nextHole));
  // Later holes keep the order the balls first played hole 1; those that never did follow.
  const laterOrder = () => [
    ...fold.firstHoleOrder,
    ...order.filter((ball) => !fold.firstHoleOrder.includes(ball)),
  ];
  /** Starting after `after`, in turn order. */
  const toPlay = (i: number, after: BallId | null) => {
    const turnOrder = i === 0 ? order : laterOrder();
    const start = after === null ? 0 : turnOrder.indexOf(after) + 1;
    const rotated = [...turnOrder.slice(start), ...turnOrder.slice(0, start)];
    return rotated.filter((ball) => nextHole(ball) === i);
  };
  /** Once the ball in play is done, a ball already put down takes over: the first in turn order. */
  const inPlayOn = (i: number): BallId | null => {
    const current = fold.inPlay[i];
    if (current !== null && !isDone(current, i)) return current;
    const early = toPlay(i, fold.lastDone[i]).find((ball) => fold.balls.get(ball)!.holes[i].placed);
    fold.inPlay[i] = early ?? null;
    return fold.inPlay[i];
  };

  /** Holes the ball skips past without finishing are left. */
  const moveTo = (ball: BallId, track: BallTrack, i: number) => {
    // Any sensor event starts the round, not only the first tee.
    fold.started = true;
    for (let skipped = Math.max(track.furthest, 0); skipped < i; skipped++) {
      if (track.holes[skipped].finish === null) fold.lastDone[skipped] = ball;
    }
    track.furthest = Math.max(track.furthest, i);
  };

  const capIfReached = (ball: BallId, hole: HoleTrack, i: number) => {
    // OPEN: Cap reached
    if (hole.finish === null && hole.strokes >= rules.strokeCap) {
      hole.finish = 'capped';
      fold.lastDone[i] = ball;
    }
  };

  for (const event of normalize(events)) {
    if (event.type === 'roundEnded') {
      fold.endedByService = true;
      continue;
    }
    if (event.type === 'couponRedeemed') {
      // A redemption before there is a coupon does nothing.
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
      player.claimed = false;
      player.named = false;
      player.name = round.balls.find((b) => b.id === event.ball)!.colorName;
      continue;
    }
    if (event.type === 'playerNamed') {
      // Who may name which ball is for the round service to check.
      const name = event.name.trim();
      player.named = name !== '';
      player.name = name || round.balls.find((b) => b.id === event.ball)!.colorName;
      continue;
    }

    const i = holeIndex.get(event.hole);
    if (i === undefined) continue;
    const hole = track.holes[i];

    if (event.type === 'scoreFixed') {
      // 0 only while the ball is still playing the hole; a hole it is done with keeps at least 1.
      const playing = i === track.furthest && finishOf(track, i) === null;
      const valid = Number.isInteger(event.strokes) && event.strokes >= (playing ? 0 : 1);
      if (!valid || i > track.furthest) continue;
      // OPEN: Cap reached (a fix is held to the cap)
      hole.strokes = Math.min(event.strokes, rules.strokeCap);
      hole.fixed = true;
      capIfReached(event.ball, hole, i);
      continue;
    }

    // None after the end, none for a hole the ball has moved past.
    if (isEnded() || i < track.furthest) continue;
    if (event.type === 'ballAtTee' && !isDone(event.ball, i)) {
      // OPEN: Tee sensor on every turn
      // Put down on the group's hole with no ball in play there, it is in play; otherwise early.
      const takesTurn = i === groupHole() && (inPlayOn(i) ?? event.ball) === event.ball;
      if (takesTurn) fold.inPlay[i] = event.ball;
    }
    moveTo(event.ball, track, i);
    if (event.type !== 'ballHoled') hole.placed = true;
    if (i === 0 && event.type !== 'ballAtTee' && !fold.firstHoleOrder.includes(event.ball)) {
      fold.firstHoleOrder.push(event.ball);
    }

    if (event.type === 'stroke') {
      // OPEN: Cap reached (strokes past the cap are not counted)
      if (hole.finish !== null) continue;
      hole.strokes += 1;
      hole.sensed += 1;
      fold.lastStroke = { ball: event.ball, hole: i };
      // The sensor decides: a ball that strokes is in play, put on the tee or not.
      fold.inPlay[i] = event.ball;
      capIfReached(event.ball, hole, i);
    } else if (event.type === 'ballHoled') {
      if (hole.finish === 'holed') continue;
      if (hole.finish === null) {
        // Holing counts as a stroke, so holing at 0 is a hole in one.
        hole.strokes = Math.max(hole.strokes, 1);
        hole.sensed = Math.max(hole.sensed, 1);
        hole.holedFirstStroke = hole.strokes === 1;
        fold.lastDone[i] = event.ball;
        // A later fix does not take the coupon back.
        if (hole.holedFirstStroke && !fold.coupon) {
          fold.coupon = { ball: event.ball, hole: event.hole, redeemed: false };
        }
      }
      hole.finish = 'holed';
      hole.holedSeq = event.seq;
    }
  }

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
        sensed: t.sensed,
        finish,
        counted: finish !== null && t.strokes > 0,
        holeInOne,
        fixed: t.fixed && t.strokes !== t.sensed,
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

  const status = isEnded() ? 'ended' : fold.started ? 'playing' : 'notStarted';
  let currentHole: number | null = null;
  let activeBall: BallId | null = null;
  let activeOnTee = false;
  let upNext: BallId[] = [];
  let turnOrder: BallId[] = [...order];
  if (status === 'ended') {
    // Keep the last hole's order, so a list in turn order stays as it was.
    const furthest = Math.max(...order.map((ball) => fold.balls.get(ball)!.furthest));
    if (furthest > 0) turnOrder = laterOrder();
  }
  if (status === 'playing') {
    let activeIndex: number;
    const last = fold.lastStroke;
    if (last && !isDone(last.ball, last.hole)) {
      // The ball that stroked last plays on until it is done.
      activeIndex = last.hole;
      activeBall = last.ball;
      activeOnTee = true;
    } else {
      // The group is on the earliest hole a ball still has to play.
      activeIndex = groupHole();
      const onTee = activeIndex <= lastIndex ? inPlayOn(activeIndex) : null;
      // With nobody on the tee, the next in turn order is up and the app waits for that ball.
      activeBall = onTee ?? toPlay(activeIndex, fold.lastDone[activeIndex] ?? null)[0] ?? null;
      activeOnTee = onTee !== null;
    }
    if (activeBall !== null && activeIndex <= lastIndex) {
      currentHole = holes[activeIndex].number;
      turnOrder = activeIndex === 0 ? [...order] : laterOrder();
      upNext = toPlay(activeIndex, activeBall).filter((ball) => ball !== activeBall);
    } else {
      activeBall = null;
      activeOnTee = false;
    }
  }

  return {
    status,
    players: order.map((ball) => ({ ...fold.players.get(ball)! })),
    currentHole,
    activeBall,
    activeOnTee,
    upNext,
    turnOrder,
    scores,
    ranking: rank(scores),
    settledRanking: rank(settledScores(scores)),
    holesInOne,
    coupon: fold.coupon && { ...fold.coupon },
    ballsReturned: fold.endedByService,
  };
}

/** Going last on a hole never puts anyone ahead: count only holes every ball is done with. */
function settledScores(scores: readonly BallScore[]): BallScore[] {
  const settled = (i: number) => scores.every((score) => score.holes[i]?.finish != null);
  return scores.map((score) => {
    const counted = score.holes.filter((h, i) => h.counted && settled(i));
    const total = counted.reduce((sum, h) => sum + h.strokes, 0);
    const par = counted.reduce((sum, h) => sum + h.par, 0);
    return { ...score, total, vsPar: total - par, holesPlayed: counted.length };
  });
}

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

/** The first copy of a `seq` wins. */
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

/** Ties share a rank (1, 1, 3) and keep group order; no tie-break. */
function rank(scores: readonly BallScore[]): RankEntry[] {
  const sorted = [...scores].sort((a, b) => a.vsPar - b.vsPar);
  return sorted.map((score) => {
    const firstTied = sorted.findIndex((other) => other.vsPar === score.vsPar);
    return { ball: score.ball, rank: firstTied + 1, total: score.total, vsPar: score.vsPar };
  });
}
