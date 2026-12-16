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
  finish: 'holed' | 'capped' | null;
  holedFirstStroke: boolean;
  holedSeq: number;
  fixed: boolean;
  placed: boolean;
}

interface BallTrack {
  furthest: number;
  holes: HoleTrack[];
}

interface Fold {
  started: boolean;
  endedByService: boolean;
  balls: Map<BallId, BallTrack>;
  players: Map<BallId, Player>;
  lastStroke: { ball: BallId; hole: number } | null;
  lastDone: (BallId | null)[];
  inPlay: (BallId | null)[];
  firstHoleOrder: BallId[];
  coupon: Coupon | null;
}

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
  const groupHole = () => Math.min(...order.map(nextHole));
  const laterOrder = () => [
    ...fold.firstHoleOrder,
    ...order.filter((ball) => !fold.firstHoleOrder.includes(ball)),
  ];
  const toPlay = (i: number, after: BallId | null) => {
    const turnOrder = i === 0 ? order : laterOrder();
    const start = after === null ? 0 : turnOrder.indexOf(after) + 1;
    const rotated = [...turnOrder.slice(start), ...turnOrder.slice(0, start)];
    return rotated.filter((ball) => nextHole(ball) === i);
  };
  const inPlayOn = (i: number): BallId | null => {
    const current = fold.inPlay[i];
    if (current !== null && !isDone(current, i)) return current;
    const early = toPlay(i, fold.lastDone[i]).find((ball) => fold.balls.get(ball)!.holes[i].placed);
    fold.inPlay[i] = early ?? null;
    return fold.inPlay[i];
  };

  const moveTo = (ball: BallId, track: BallTrack, i: number) => {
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
      const name = event.name.trim();
      player.named = name !== '';
      player.name = name || round.balls.find((b) => b.id === event.ball)!.colorName;
      continue;
    }

    const i = holeIndex.get(event.hole);
    if (i === undefined) continue;
    const hole = track.holes[i];

    if (event.type === 'scoreFixed') {
      const playing = i === track.furthest && finishOf(track, i) === null;
      const valid = Number.isInteger(event.strokes) && event.strokes >= (playing ? 0 : 1);
      if (!valid || i > track.furthest) continue;
      // OPEN: Cap reached (a fix is held to the cap)
      hole.strokes = Math.min(event.strokes, rules.strokeCap);
      hole.fixed = true;
      capIfReached(event.ball, hole, i);
      continue;
    }

    if (isEnded() || i < track.furthest) continue;
    if (event.type === 'ballAtTee' && !isDone(event.ball, i)) {
      // OPEN: Tee sensor on every turn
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
      fold.inPlay[i] = event.ball;
      capIfReached(event.ball, hole, i);
    } else if (event.type === 'ballHoled') {
      if (hole.finish === 'holed') continue;
      if (hole.finish === null) {
        hole.strokes = Math.max(hole.strokes, 1);
        hole.sensed = Math.max(hole.sensed, 1);
        hole.holedFirstStroke = hole.strokes === 1;
        fold.lastDone[i] = event.ball;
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
    const furthest = Math.max(...order.map((ball) => fold.balls.get(ball)!.furthest));
    if (furthest > 0) turnOrder = laterOrder();
  }
  if (status === 'playing') {
    let activeIndex: number;
    const last = fold.lastStroke;
    if (last && !isDone(last.ball, last.hole)) {
      activeIndex = last.hole;
      activeBall = last.ball;
      activeOnTee = true;
    } else {
      activeIndex = groupHole();
      const onTee = activeIndex <= lastIndex ? inPlayOn(activeIndex) : null;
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

function rank(scores: readonly BallScore[]): RankEntry[] {
  const sorted = [...scores].sort((a, b) => a.vsPar - b.vsPar);
  return sorted.map((score) => {
    const firstTied = sorted.findIndex((other) => other.vsPar === score.vsPar);
    return { ball: score.ball, rank: firstTied + 1, total: score.total, vsPar: score.vsPar };
  });
}
