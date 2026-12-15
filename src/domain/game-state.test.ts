import { venues } from '@/venue/venues';

import { gameState } from './game-state';
import type { BallId, GameRules, GameState, Round, RoundEvent } from './types';

// A short course keeps the logs readable: three holes, par 2, 3 and 4.
const round: Round = {
  joinCode: '1234',
  course: {
    holes: [
      { number: 1, par: 2 },
      { number: 2, par: 3 },
      { number: 3, par: 4 },
    ],
  },
  balls: [
    { id: 'A', colorName: 'Red' },
    { id: 'B', colorName: 'Blue' },
    { id: 'C', colorName: 'Yellow' },
  ],
};
const rules: GameRules = { strokeCap: 9 };

type Unsequenced = RoundEvent extends infer E
  ? E extends RoundEvent
    ? Omit<E, 'seq'>
    : never
  : never;

const tee = (hole: number, ball: BallId): Unsequenced => ({ type: 'ballAtTee', hole, ball });
const stroke = (hole: number, ball: BallId): Unsequenced => ({ type: 'stroke', hole, ball });
const holed = (hole: number, ball: BallId): Unsequenced => ({ type: 'ballHoled', hole, ball });
const fix = (hole: number, ball: BallId, strokes: number): Unsequenced => ({
  type: 'scoreFixed',
  hole,
  ball,
  strokes,
});
const joined = (ball: BallId): Unsequenced => ({ type: 'playerJoined', ball });
const named = (ball: BallId, name: string): Unsequenced => ({ type: 'playerNamed', ball, name });
const released = (ball: BallId): Unsequenced => ({ type: 'playerReleased', ball });
const ended = (): Unsequenced => ({ type: 'roundEnded' });
const redeemed = (): Unsequenced => ({ type: 'couponRedeemed' });

/** `strokes` strokes, then the ball goes in. */
const holeOut = (hole: number, ball: BallId, strokes: number): Unsequenced[] => [
  ...Array.from({ length: strokes }, () => stroke(hole, ball)),
  holed(hole, ball),
];
/** Every ball of the round arrives at the tee. */
const allAtTee = (hole: number): Unsequenced[] => round.balls.map((b) => tee(hole, b.id));

/** Events, or nested lists of them. */
type Steps = Unsequenced | Steps[];

/** Numbers the events in the order given. */
function sequence(steps: Steps[]): RoundEvent[] {
  const flatten = (step: Steps): Unsequenced[] =>
    Array.isArray(step) ? step.flatMap(flatten) : [step];
  return steps.flatMap(flatten).map((event, i) => ({ ...event, seq: i + 1 }) as RoundEvent);
}

function play(events: Steps[], options: { rules?: GameRules; round?: Round } = {}): GameState {
  return gameState(options.round ?? round, sequence(events), options.rules ?? rules);
}

const scoreOf = (state: GameState, ball: BallId) => state.scores.find((s) => s.ball === ball)!;
const holeOf = (state: GameState, ball: BallId, hole: number) =>
  scoreOf(state, ball).holes.find((h) => h.hole === hole)!;
const playerOf = (state: GameState, ball: BallId) => state.players.find((p) => p.ball === ball)!;

/** A whole first hole: A in 2, B in 3, C in 4. */
const firstHole = [allAtTee(1), holeOut(1, 'A', 2), holeOut(1, 'B', 3), holeOut(1, 'C', 4)];

describe('gameState', () => {
  describe('an empty round', () => {
    const state = play([]);

    it('has not started and nobody has the turn', () => {
      expect(state.status).toBe('notStarted');
      expect(state.activeBall).toBeNull();
      expect(state.currentHole).toBeNull();
      expect(state.upNext).toEqual([]);
    });

    it('lists every ball as an unclaimed player named after its colour, in group order', () => {
      expect(state.players).toEqual([
        { ball: 'A', name: 'Red', named: false, claimed: false },
        { ball: 'B', name: 'Blue', named: false, claimed: false },
        { ball: 'C', name: 'Yellow', named: false, claimed: false },
      ]);
    });

    it('has a blank scorecard per ball, one entry per course hole', () => {
      expect(state.scores.map((s) => s.ball)).toEqual(['A', 'B', 'C']);
      for (const score of state.scores) {
        expect(score).toMatchObject({ total: 0, vsPar: 0, holesPlayed: 0 });
        expect(score.holes.map((h) => [h.hole, h.par])).toEqual([
          [1, 2],
          [2, 3],
          [3, 4],
        ]);
        for (const hole of score.holes) {
          expect(hole).toMatchObject({ strokes: 0, finish: null, counted: false });
          expect(hole).toMatchObject({ holeInOne: false, fixed: false });
        }
      }
    });

    it('ranks everyone level, in group order', () => {
      expect(state.ranking.map((r) => [r.ball, r.rank])).toEqual([
        ['A', 1],
        ['B', 1],
        ['C', 1],
      ]);
    });

    it('has no hole in one', () => {
      expect(state.holesInOne).toEqual([]);
      expect(state.coupon).toBeNull();
    });
  });

  describe('round start', () => {
    it('starts when a ball arrives at the first tee', () => {
      const state = play([tee(1, 'B')]);
      expect(state.status).toBe('playing');
      expect(state.currentHole).toBe(1);
    });

    it('does not start on joins and names alone', () => {
      expect(play([joined('A'), named('A', 'Sam')]).status).toBe('notStarted');
    });

    it('also starts on a stroke when the tee sensor missed the ball', () => {
      const state = play([stroke(1, 'A')]);
      expect(state.status).toBe('playing');
      expect(holeOf(state, 'A', 1).strokes).toBe(1);
    });

    it('gives the first turn to the first ball in group order', () => {
      const state = play([allAtTee(1)]);
      expect(state.activeBall).toBe('A');
      expect(state.upNext).toEqual(['B', 'C']);
    });
  });

  describe('players', () => {
    it('takes a typed name', () => {
      const state = play([named('B', 'Sam')]);
      expect(playerOf(state, 'B')).toMatchObject({ name: 'Sam', named: true });
    });

    it('trims a name, and goes back to the colour when the name is cleared', () => {
      expect(playerOf(play([named('B', '  Sam ')]), 'B').name).toBe('Sam');
      const cleared = play([named('B', 'Sam'), named('B', '   ')]);
      expect(playerOf(cleared, 'B')).toMatchObject({ name: 'Blue', named: false });
    });

    it('marks a ball claimed when a phone joins with it; the others stay open seats', () => {
      const state = play([joined('A')]);
      expect(playerOf(state, 'A').claimed).toBe(true);
      expect(playerOf(state, 'B').claimed).toBe(false);
    });

    it('makes a released ball an open seat again, called by its colour', () => {
      const state = play([joined('B'), named('B', 'Sam'), released('B')]);
      expect(playerOf(state, 'B')).toMatchObject({ claimed: false, named: false, name: 'Blue' });
      expect(playerOf(play([joined('B'), released('B'), joined('B')]), 'B').claimed).toBe(true);
    });

    it('lets a player join and be named mid-round without touching scores or the turn', () => {
      const before = play([firstHole, allAtTee(2), stroke(2, 'B')]);
      const after = play([firstHole, allAtTee(2), stroke(2, 'B'), joined('C'), named('C', 'Kim')]);
      expect(playerOf(after, 'C')).toMatchObject({ name: 'Kim', claimed: true });
      expect(after.scores).toEqual(before.scores);
      expect(after.activeBall).toBe(before.activeBall);
    });

    it('ignores a ball that is not in the round', () => {
      const state = play([joined('Z'), named('Z', 'Ghost')]);
      expect(state.players.map((p) => p.ball)).toEqual(['A', 'B', 'C']);
    });
  });

  describe('strokes and scores', () => {
    it('counts strokes per ball per hole', () => {
      const state = play([allAtTee(1), stroke(1, 'A'), stroke(1, 'A'), stroke(1, 'B')]);
      expect(holeOf(state, 'A', 1).strokes).toBe(2);
      expect(holeOf(state, 'B', 1).strokes).toBe(1);
      expect(holeOf(state, 'C', 1).strokes).toBe(0);
    });

    it('does not count a hole in the total until the ball is done with it', () => {
      const state = play([allAtTee(1), stroke(1, 'A'), stroke(1, 'A')]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ finish: null, counted: false });
      expect(scoreOf(state, 'A')).toMatchObject({ total: 0, vsPar: 0, holesPlayed: 0 });
    });

    it('adds a holed hole to the total and vs par', () => {
      const state = play([firstHole, allAtTee(2), holeOut(2, 'A', 5)]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 2, finish: 'holed', counted: true });
      expect(scoreOf(state, 'A')).toMatchObject({ total: 7, vsPar: 2, holesPlayed: 2 });
      expect(scoreOf(state, 'B')).toMatchObject({ total: 3, vsPar: 1, holesPlayed: 1 });
      expect(scoreOf(state, 'C')).toMatchObject({ total: 4, vsPar: 2, holesPlayed: 1 });
    });

    it('ignores a stroke after the ball is in the cup', () => {
      const state = play([allAtTee(1), holeOut(1, 'A', 2), stroke(1, 'A')]);
      expect(holeOf(state, 'A', 1).strokes).toBe(2);
    });

    it('counts a ball holed with no stroke recorded as one stroke', () => {
      const state = play([allAtTee(1), holed(1, 'A')]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 1, finish: 'holed' });
    });
  });

  describe('turn: play the hole out', () => {
    it('keeps the turn on a ball until it is holed', () => {
      const state = play([allAtTee(1), stroke(1, 'A'), stroke(1, 'A'), stroke(1, 'A')]);
      expect(state.activeBall).toBe('A');
    });

    it('suggests the next unholed ball in group order once a ball is holed', () => {
      const state = play([allAtTee(1), holeOut(1, 'A', 2)]);
      expect(state.activeBall).toBe('B');
      expect(state.upNext).toEqual(['C']);
    });

    it('wraps round the group order and skips balls already holed', () => {
      // B plays first and is holed: C is next, then A.
      const state = play([allAtTee(1), holeOut(1, 'B', 2)]);
      expect(state.activeBall).toBe('C');
      expect(state.upNext).toEqual(['A']);
      const later = play([allAtTee(1), holeOut(1, 'B', 2), holeOut(1, 'C', 2)]);
      expect(later.activeBall).toBe('A');
      expect(later.upNext).toEqual([]);
    });

    it('lets the sensor decide: a different ball that strokes becomes the active ball', () => {
      const state = play([allAtTee(1), stroke(1, 'C')]);
      expect(state.activeBall).toBe('C');
      expect(state.upNext).toEqual(['A', 'B']);
    });

    it('moves on from a ball that strokes out of turn once it is holed', () => {
      const state = play([allAtTee(1), stroke(1, 'A'), holeOut(1, 'C', 1)]);
      // A had stroked last before C took over; C is holed, so the suggestion goes on from C.
      expect(state.activeBall).toBe('A');
      expect(state.upNext).toEqual(['B']);
    });

    it('moves to the next hole once every ball is done, starting with the first in order', () => {
      const state = play([firstHole]);
      expect(state.currentHole).toBe(2);
      expect(state.activeBall).toBe('A');
      expect(state.upNext).toEqual(['B', 'C']);
    });

    it('keeps the order the balls first played hole 1 in, on every later hole', () => {
      // Hole 1 is played C, A, B: hole 2 and on start with C, then A, then B.
      const hole1 = [allAtTee(1), holeOut(1, 'C', 2), holeOut(1, 'A', 3), holeOut(1, 'B', 2)];
      const state = play([hole1]);
      expect(state.currentHole).toBe(2);
      expect(state.activeBall).toBe('C');
      expect(state.upNext).toEqual(['A', 'B']);
      const hole2 = [allAtTee(2), holeOut(2, 'C', 2), holeOut(2, 'A', 2), holeOut(2, 'B', 2)];
      const later = play([hole1, hole2]);
      expect(later.currentHole).toBe(3);
      expect(later.activeBall).toBe('C');
      expect(later.upNext).toEqual(['A', 'B']);
    });

    it('puts a ball that never played hole 1 after the others, in group order', () => {
      // B skips hole 1 and joins at the hole 2 tee.
      const state = play([
        tee(1, 'A'),
        tee(1, 'C'),
        holeOut(1, 'C', 2),
        holeOut(1, 'A', 2),
        tee(2, 'C'),
        tee(2, 'A'),
        tee(2, 'B'),
      ]);
      expect(state.currentHole).toBe(2);
      expect(state.activeBall).toBe('C');
      expect(state.upNext).toEqual(['A', 'B']);
    });

    it('gives the turn order of the hole being played: group order on hole 1, then the hole 1 order', () => {
      expect(play([]).turnOrder).toEqual(['A', 'B', 'C']);
      const hole1 = [allAtTee(1), holeOut(1, 'C', 2), holeOut(1, 'A', 3)];
      // The sensor decided C went first, but hole 1 keeps group order.
      expect(play([hole1]).turnOrder).toEqual(['A', 'B', 'C']);
      const done = play([hole1, holeOut(1, 'B', 2)]);
      expect(done.currentHole).toBe(2);
      expect(done.turnOrder).toEqual(['C', 'A', 'B']);
    });

    it('keeps the turn order of the last hole played once the round has ended', () => {
      const hole1 = [allAtTee(1), holeOut(1, 'C', 2), holeOut(1, 'A', 3), holeOut(1, 'B', 2)];
      const hole2 = [allAtTee(2), holeOut(2, 'C', 2), holeOut(2, 'A', 2)];
      const ended = play([hole1, hole2, { type: 'roundEnded' }]);
      expect(ended.status).toBe('ended');
      expect(ended.turnOrder).toEqual(['C', 'A', 'B']);
      // Ended during hole 1: hole 1's group order.
      const early = play([allAtTee(1), holeOut(1, 'C', 2), { type: 'roundEnded' }]);
      expect(early.turnOrder).toEqual(['A', 'B', 'C']);
    });

    it('puts a ball that never played hole 1 last in the turn order of later holes', () => {
      const state = play([
        tee(1, 'A'),
        tee(1, 'C'),
        holeOut(1, 'C', 2),
        holeOut(1, 'A', 2),
        allAtTee(2),
      ]);
      expect(state.turnOrder).toEqual(['C', 'A', 'B']);
    });

    it('keeps the group on a hole while a ball still plays it, even if others wait at the next tee', () => {
      const state = play([
        allAtTee(1),
        holeOut(1, 'A', 2),
        tee(2, 'A'),
        holeOut(1, 'B', 2),
        tee(2, 'B'),
      ]);
      expect(state.currentHole).toBe(1);
      expect(state.activeBall).toBe('C');
      expect(state.upNext).toEqual([]);
    });
  });

  describe('turn: a turn starts on the tee', () => {
    // OPEN: Tee sensor on every turn
    /** The ball is put on the tee, plays `strokes` and goes in. */
    const turn = (hole: number, ball: BallId, strokes: number): Unsequenced[] => [
      tee(hole, ball),
      ...holeOut(hole, ball, strokes),
    ];
    const turnOf = (state: GameState) => ({
      hole: state.currentHole,
      up: state.activeBall,
      onTee: state.activeOnTee,
      upNext: state.upNext,
    });

    it('has nobody up before the round, and the ball put on the first tee in play', () => {
      expect(turnOf(play([]))).toEqual({ hole: null, up: null, onTee: false, upNext: [] });
      expect(turnOf(play([tee(1, 'A')]))).toEqual({
        hole: 1,
        up: 'A',
        onTee: true,
        upNext: ['B', 'C'],
      });
    });

    it('starts with whichever ball is put on the first tee', () => {
      expect(turnOf(play([tee(1, 'B')]))).toEqual({
        hole: 1,
        up: 'B',
        onTee: true,
        upNext: ['C', 'A'],
      });
    });

    it('names the next ball in order once a ball is holed, and waits for it at the tee', () => {
      const state = play([turn(1, 'A', 2)]);
      expect(turnOf(state)).toEqual({ hole: 1, up: 'B', onTee: false, upNext: ['C'] });
    });

    it('puts the named ball in play once it is on the tee', () => {
      const state = play([turn(1, 'A', 2), tee(1, 'B')]);
      expect(turnOf(state)).toEqual({ hole: 1, up: 'B', onTee: true, upNext: ['C'] });
    });

    it('swaps to another ball put on the tee while waiting; the order goes on from it', () => {
      const swapped = play([turn(1, 'A', 2), tee(1, 'C')]);
      expect(turnOf(swapped)).toEqual({ hole: 1, up: 'C', onTee: true, upNext: ['B'] });
      const after = play([turn(1, 'A', 2), turn(1, 'C', 3)]);
      expect(turnOf(after)).toEqual({ hole: 1, up: 'B', onTee: false, upNext: [] });
    });

    it('changes nothing for a ball put down while another is still putting', () => {
      const putting = [tee(1, 'A'), stroke(1, 'A')];
      const early = play([putting, tee(1, 'C')]);
      expect(turnOf(early)).toEqual(turnOf(play([putting])));
      expect(turnOf(early)).toEqual({ hole: 1, up: 'A', onTee: true, upNext: ['B', 'C'] });
    });

    it('puts a ball put down early in play as soon as the ball before it is done', () => {
      const state = play([tee(1, 'A'), stroke(1, 'A'), tee(1, 'C'), holed(1, 'A')]);
      expect(turnOf(state)).toEqual({ hole: 1, up: 'C', onTee: true, upNext: ['B'] });
    });

    it('takes balls put down early in turn order, not in the order they were put down', () => {
      const early = [tee(1, 'A'), stroke(1, 'A'), tee(1, 'C'), tee(1, 'B')];
      const first = play([early, holed(1, 'A')]);
      expect(turnOf(first)).toEqual({ hole: 1, up: 'B', onTee: true, upNext: ['C'] });
      const second = play([early, holed(1, 'A'), holeOut(1, 'B', 2)]);
      expect(turnOf(second)).toEqual({ hole: 1, up: 'C', onTee: true, upNext: [] });
    });

    it('keeps the first ball put down while waiting in play when another follows it', () => {
      const state = play([turn(1, 'A', 2), tee(1, 'C'), tee(1, 'B')]);
      expect(turnOf(state)).toEqual({ hole: 1, up: 'C', onTee: true, upNext: ['B'] });
    });

    it('puts a ball in play from its first stroke when the tee sensor missed it', () => {
      const named = play([turn(1, 'A', 2), stroke(1, 'B')]);
      expect(turnOf(named)).toEqual({ hole: 1, up: 'B', onTee: true, upNext: ['C'] });
      const other = play([turn(1, 'A', 2), stroke(1, 'C')]);
      expect(turnOf(other)).toEqual({ hole: 1, up: 'C', onTee: true, upNext: ['B'] });
    });

    it('still lets a ball that strokes take over from a ball in play', () => {
      const state = play([tee(1, 'A'), stroke(1, 'A'), tee(1, 'C'), stroke(1, 'C')]);
      expect(turnOf(state)).toEqual({ hole: 1, up: 'C', onTee: true, upNext: ['A', 'B'] });
    });

    it('waits for the first ball of the next hole at its tee', () => {
      const hole1 = [turn(1, 'A', 2), turn(1, 'B', 3), turn(1, 'C', 2)];
      expect(turnOf(play(hole1))).toEqual({ hole: 2, up: 'A', onTee: false, upNext: ['B', 'C'] });
      expect(turnOf(play([hole1, tee(2, 'A')]))).toMatchObject({ up: 'A', onTee: true });
    });

    it('counts a ball put on the next tee before its hole is done as early there', () => {
      // A goes on to the hole 2 tee while B and C still play hole 1.
      const ahead = [turn(1, 'A', 2), tee(2, 'A'), tee(1, 'C')];
      expect(turnOf(play(ahead))).toEqual({ hole: 1, up: 'C', onTee: true, upNext: ['B'] });
      const next = play([ahead, holeOut(1, 'C', 2), turn(1, 'B', 2)]);
      expect(turnOf(next)).toEqual({ hole: 2, up: 'A', onTee: true, upNext: ['C', 'B'] });
    });

    it('leaves the hole of a ball that goes on to the next tee, and waits for the next ball', () => {
      const state = play([tee(1, 'A'), stroke(1, 'A'), tee(2, 'A')]);
      expect(holeOf(state, 'A', 1).finish).toBe('left');
      expect(turnOf(state)).toEqual({ hole: 1, up: 'B', onTee: false, upNext: ['C'] });
    });

    it('waits for the next ball once the ball in play reaches the cap', () => {
      // OPEN: Cap reached
      const cap3: GameRules = { strokeCap: 3 };
      const three = [stroke(1, 'A'), stroke(1, 'A'), stroke(1, 'A')];
      const capped = play([tee(1, 'A'), three], { rules: cap3 });
      expect(turnOf(capped)).toEqual({ hole: 1, up: 'B', onTee: false, upNext: ['C'] });
      const early = play([tee(1, 'A'), three.slice(1), tee(1, 'B'), three[0]], { rules: cap3 });
      expect(turnOf(early)).toEqual({ hole: 1, up: 'B', onTee: true, upNext: ['C'] });
    });

    it('waits for the next ball once a fix to the cap finishes the hole', () => {
      const cap3: GameRules = { strokeCap: 3 };
      const fixed = [tee(1, 'A'), stroke(1, 'A'), fix(1, 'A', 3)];
      expect(turnOf(play(fixed, { rules: cap3 }))).toMatchObject({ up: 'B', onTee: false });
      expect(turnOf(play([fixed, tee(1, 'B')], { rules: cap3 }))).toMatchObject({
        up: 'B',
        onTee: true,
      });
    });

    it('keeps the ball in play through a fix on its own hole', () => {
      const state = play([tee(1, 'A'), stroke(1, 'A'), stroke(1, 'A'), fix(1, 'A', 1)]);
      expect(turnOf(state)).toMatchObject({ up: 'A', onTee: true });
    });

    it('does not give the turn to a holed ball put back on the tee', () => {
      const state = play([turn(1, 'A', 2), tee(1, 'A')]);
      expect(turnOf(state)).toEqual({ hole: 1, up: 'B', onTee: false, upNext: ['C'] });
    });

    it('has nobody up once the round has ended', () => {
      const state = play([tee(1, 'A'), stroke(1, 'A'), ended()]);
      expect(turnOf(state)).toEqual({ hole: null, up: null, onTee: false, upNext: [] });
    });

    it('gives the same turn whatever order the events arrive in, and with repeats', () => {
      const events = sequence([turn(1, 'A', 2), tee(1, 'C'), stroke(1, 'C'), tee(1, 'B')]);
      const expected = gameState(round, events, rules);
      expect(expected).toMatchObject({ activeBall: 'C', activeOnTee: true });
      expect(gameState(round, [...events].reverse(), rules)).toEqual(expected);
      expect(gameState(round, [...events, events[4], events.at(-1)!], rules)).toEqual(expected);
    });
  });

  describe('stroke cap', () => {
    const cap3: GameRules = { strokeCap: 3 };

    it('finishes a ball on the hole when it reaches the cap, and the turn moves on', () => {
      // OPEN: Cap reached
      const state = play([allAtTee(1), stroke(1, 'A'), stroke(1, 'A'), stroke(1, 'A')], {
        rules: cap3,
      });
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 3, finish: 'capped', counted: true });
      expect(state.activeBall).toBe('B');
    });

    it('ignores strokes past the cap', () => {
      // OPEN: Cap reached
      const state = play([allAtTee(1), Array.from({ length: 5 }, () => stroke(1, 'A'))], {
        rules: cap3,
      });
      expect(holeOf(state, 'A', 1).strokes).toBe(3);
    });

    it('counts a ball holed on the capping stroke as holed', () => {
      const state = play([allAtTee(1), holeOut(1, 'A', 3)], { rules: cap3 });
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 3, finish: 'holed' });
    });

    it('takes the cap from the venue rules', () => {
      const venueRules = venues.cync.rules;
      const nine = Array.from({ length: 9 }, () => stroke(1, 'A'));
      const state = play([allAtTee(1), nine, stroke(1, 'A')], { rules: venueRules });
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: venueRules.strokeCap });
      expect(holeOf(state, 'A', 1).finish).toBe('capped');
    });
  });

  describe('unfinished hole', () => {
    it('keeps the strokes of a ball that turns up at the next tee without holing', () => {
      const state = play([
        allAtTee(1),
        stroke(1, 'A'),
        stroke(1, 'A'),
        stroke(1, 'A'),
        tee(2, 'A'),
      ]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 3, finish: 'left', counted: true });
      expect(scoreOf(state, 'A')).toMatchObject({ total: 3, vsPar: 1 });
      expect(state.activeBall).toBe('B');
    });

    it('moves a ball on when it strokes on a later hole and the tee sensor missed it', () => {
      const state = play([allAtTee(1), stroke(1, 'A'), stroke(2, 'A')]);
      expect(holeOf(state, 'A', 1).finish).toBe('left');
      expect(holeOf(state, 'A', 2).strokes).toBe(1);
    });

    it('does not count a skipped hole with no strokes', () => {
      const state = play([firstHole, tee(3, 'A')]);
      expect(holeOf(state, 'A', 2)).toMatchObject({ strokes: 0, finish: 'left', counted: false });
      expect(scoreOf(state, 'A')).toMatchObject({ total: 2, vsPar: 0, holesPlayed: 1 });
    });

    it('ignores play on a hole the ball has already moved past', () => {
      const state = play([allAtTee(1), stroke(1, 'A'), tee(2, 'A'), stroke(1, 'A'), holed(1, 'A')]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 1, finish: 'left' });
    });
  });

  describe('fix a score', () => {
    it('corrects a score after the fact, and the totals follow', () => {
      const state = play([firstHole, allAtTee(2), fix(1, 'C', 2)]);
      expect(holeOf(state, 'C', 1)).toMatchObject({ strokes: 2, fixed: true, finish: 'holed' });
      expect(scoreOf(state, 'C')).toMatchObject({ total: 2, vsPar: 0 });
    });

    it('keeps what the sensors counted beside the fix', () => {
      const state = play([firstHole, allAtTee(2), fix(1, 'C', 2), fix(1, 'B', 3)]);
      expect(holeOf(state, 'C', 1)).toMatchObject({ strokes: 2, sensed: 4, fixed: true });
      expect(holeOf(state, 'B', 1)).toMatchObject({ strokes: 3, sensed: 3, fixed: false });
      expect(holeOf(state, 'A', 2)).toMatchObject({ strokes: 0, sensed: 0 });
    });

    it('counts holing at no strokes as one sensed', () => {
      const state = play([allAtTee(1), holeOut(1, 'A', 0), fix(1, 'A', 2)]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 2, sensed: 1 });
    });

    it('corrects an unfinished hole', () => {
      const state = play([allAtTee(1), stroke(1, 'A'), tee(2, 'A'), fix(1, 'A', 4)]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 4, finish: 'left', counted: true });
    });

    it('fills in a skipped hole', () => {
      const state = play([firstHole, tee(3, 'A'), fix(2, 'A', 3)]);
      expect(holeOf(state, 'A', 2)).toMatchObject({ strokes: 3, counted: true });
    });

    it('replaces the count on the hole being played, and later strokes add to it', () => {
      const state = play([
        allAtTee(1),
        stroke(1, 'A'),
        stroke(1, 'A'),
        fix(1, 'A', 1),
        stroke(1, 'A'),
      ]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 2, sensed: 3, finish: null });
      expect(state.activeBall).toBe('A');
    });

    it('can be fixed again; the last fix wins', () => {
      const state = play([firstHole, fix(1, 'B', 5), fix(1, 'B', 4)]);
      expect(holeOf(state, 'B', 1).strokes).toBe(4);
    });

    it('holds a fix to the cap, and a fix to the cap finishes the hole', () => {
      // OPEN: Cap reached
      const cap3: GameRules = { strokeCap: 3 };
      const state = play([firstHole, fix(1, 'B', 7)], { rules: cap3 });
      expect(holeOf(state, 'B', 1).strokes).toBe(3);
      const playing = play([allAtTee(1), stroke(1, 'A'), fix(1, 'A', 3)], { rules: cap3 });
      expect(holeOf(playing, 'A', 1).finish).toBe('capped');
      expect(playing.activeBall).toBe('B');
    });

    it('ignores a fix that is not a whole number of at least 1 on a finished hole', () => {
      for (const strokes of [0, -1, 2.5, NaN]) {
        const state = play([firstHole, fix(1, 'A', strokes)]);
        expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 2, fixed: false });
      }
    });

    it('takes a fix to 0 while the ball is still playing the hole', () => {
      // A stroke the sensor counted by mistake, before the ball was really played.
      const state = play([allAtTee(1), stroke(1, 'A'), fix(1, 'A', 0)]);
      expect(holeOf(state, 'A', 1)).toMatchObject({ strokes: 0, fixed: true, finish: null });
      expect(state.activeBall).toBe('A');
    });

    it('ignores a fix to 0 on a hole the ball is done with, or a negative one while playing', () => {
      const left = play([allAtTee(1), stroke(1, 'A'), tee(2, 'A'), fix(1, 'A', 0)]);
      expect(holeOf(left, 'A', 1)).toMatchObject({ strokes: 1, fixed: false });
      const playing = play([allAtTee(1), stroke(1, 'A'), fix(1, 'A', -1)]);
      expect(holeOf(playing, 'A', 1)).toMatchObject({ strokes: 1, fixed: false });
    });

    it('ignores a fix on a hole the ball has not reached', () => {
      const state = play([allAtTee(1), fix(3, 'A', 2)]);
      expect(holeOf(state, 'A', 3)).toMatchObject({ strokes: 0, fixed: false });
    });

    it('still applies after the round has ended', () => {
      const state = play([firstHole, ended(), fix(1, 'A', 3)]);
      expect(state.status).toBe('ended');
      expect(holeOf(state, 'A', 1).strokes).toBe(3);
    });
  });

  describe('hole in one', () => {
    it('is a ball holed on its first stroke on the hole', () => {
      const state = play([allAtTee(1), holeOut(1, 'B', 1)]);
      expect(holeOf(state, 'B', 1).holeInOne).toBe(true);
      expect(state.holesInOne).toEqual([{ ball: 'B', hole: 1 }]);
    });

    it('is not a ball holed on a later stroke', () => {
      const state = play([allAtTee(1), holeOut(1, 'B', 2)]);
      expect(holeOf(state, 'B', 1).holeInOne).toBe(false);
      expect(state.holesInOne).toEqual([]);
    });

    it('counts a ball holed with no stroke recorded as a hole in one', () => {
      expect(holeOf(play([allAtTee(1), holed(1, 'A')]), 'A', 1).holeInOne).toBe(true);
    });

    it('gives the round its coupon on the first one, and keeps it for later ones', () => {
      const state = play([
        allAtTee(1),
        holeOut(1, 'C', 1),
        holeOut(1, 'A', 1),
        holeOut(1, 'B', 2),
        allAtTee(2),
        holeOut(2, 'B', 1),
      ]);
      expect(state.coupon).toEqual({ ball: 'C', hole: 1, redeemed: false });
      expect(state.holesInOne).toEqual([
        { ball: 'C', hole: 1 },
        { ball: 'A', hole: 1 },
        { ball: 'B', hole: 2 },
      ]);
    });

    it('is not made by a fix to 1', () => {
      const state = play([firstHole, fix(1, 'B', 1)]);
      expect(holeOf(state, 'B', 1).holeInOne).toBe(false);
      expect(state.coupon).toBeNull();
    });

    it('is taken away by a fix to more than 1, but a coupon given stays given', () => {
      const state = play([
        allAtTee(1),
        holeOut(1, 'A', 1),
        holeOut(1, 'B', 1),
        holeOut(1, 'C', 2),
        fix(1, 'A', 2),
      ]);
      expect(holeOf(state, 'A', 1).holeInOne).toBe(false);
      expect(state.holesInOne).toEqual([{ ball: 'B', hole: 1 }]);
      // The coupon is A's still: B's later one does not earn a second.
      expect(state.coupon).toEqual({ ball: 'A', hole: 1, redeemed: false });
    });

    it('gives the coupon for a ball in the cup with no stroke counted', () => {
      expect(play([allAtTee(1), holed(1, 'A')]).coupon).toEqual({
        ball: 'A',
        hole: 1,
        redeemed: false,
      });
    });
  });

  describe('coupon', () => {
    const aced = [allAtTee(1), holeOut(1, 'A', 1)];

    it('is redeemed by any phone, once', () => {
      const state = play([aced, redeemed(), redeemed()]);
      expect(state.coupon).toEqual({ ball: 'A', hole: 1, redeemed: true });
    });

    it('ignores a redemption before the coupon is earned', () => {
      const state = play([allAtTee(1), redeemed(), holeOut(1, 'A', 1)]);
      expect(state.coupon).toEqual({ ball: 'A', hole: 1, redeemed: false });
    });

    it('can be redeemed after the round has ended', () => {
      const state = play([aced, ended(), redeemed()]);
      expect(state.status).toBe('ended');
      expect(state.coupon?.redeemed).toBe(true);
    });

    it('does not start the round', () => {
      expect(play([redeemed()]).status).toBe('notStarted');
    });
  });

  describe('the race (running totals, Results’ Against par)', () => {
    it('gives the total and vs par after every hole, one entry per course hole', () => {
      // A: 2 (par 2), 2 (par 3), 6 (par 4). B: 3, 3, 3.
      const state = play([
        firstHole,
        allAtTee(2),
        holeOut(2, 'A', 2),
        holeOut(2, 'B', 3),
        holeOut(2, 'C', 3),
        allAtTee(3),
        holeOut(3, 'A', 6),
        holeOut(3, 'B', 3),
        holeOut(3, 'C', 4),
      ]);
      expect(scoreOf(state, 'A').running).toEqual([
        { total: 2, vsPar: 0 },
        { total: 4, vsPar: -1 },
        { total: 10, vsPar: 1 },
      ]);
      expect(scoreOf(state, 'B').running).toEqual([
        { total: 3, vsPar: 1 },
        { total: 6, vsPar: 1 },
        { total: 9, vsPar: 0 },
      ]);
    });

    it('ends on the ball’s total and vs par', () => {
      const state = play([firstHole]);
      for (const score of state.scores) {
        expect(score.running.at(-1)).toEqual({ total: score.total, vsPar: score.vsPar });
      }
    });

    it('stays level over a hole that does not count (skipped, or not played yet)', () => {
      // A skips hole 2 with no strokes; nobody has played hole 3.
      const state = play([firstHole, allAtTee(2), allAtTee(3), stroke(3, 'A')]);
      expect(scoreOf(state, 'A').running).toEqual([
        { total: 2, vsPar: 0 },
        { total: 2, vsPar: 0 },
        { total: 2, vsPar: 0 },
      ]);
    });

    it('follows a fix', () => {
      const state = play([firstHole, fix(1, 'C', 2)]);
      expect(scoreOf(state, 'C').running[0]).toEqual({ total: 2, vsPar: 0 });
    });
  });

  describe('ranking', () => {
    it('ranks by vs par, best first', () => {
      const state = play([firstHole]);
      expect(state.ranking).toEqual([
        { ball: 'A', rank: 1, total: 2, vsPar: 0 },
        { ball: 'B', rank: 2, total: 3, vsPar: 1 },
        { ball: 'C', rank: 3, total: 4, vsPar: 2 },
      ]);
    });

    it('ranks mid-round on the holes each ball is done with', () => {
      // B: -1 on hole 1, level on hole 2. A: level on hole 1, still putting on hole 2. C: +1.
      const state = play([
        allAtTee(1),
        holeOut(1, 'B', 1),
        holeOut(1, 'A', 2),
        holeOut(1, 'C', 3),
        allAtTee(2),
        holeOut(2, 'B', 3),
        stroke(2, 'A'),
        stroke(2, 'A'),
        stroke(2, 'A'),
      ]);
      expect(state.ranking.map((r) => [r.ball, r.rank, r.vsPar])).toEqual([
        ['B', 1, -1],
        ['A', 2, 0],
        ['C', 3, 1],
      ]);
    });

    it('gives tied balls the same rank, then skips (1, 1, 3), with ties in group order', () => {
      const state = play([allAtTee(1), holeOut(1, 'A', 3), holeOut(1, 'B', 2), holeOut(1, 'C', 2)]);
      expect(state.ranking.map((r) => [r.ball, r.rank])).toEqual([
        ['B', 1],
        ['C', 1],
        ['A', 3],
      ]);
    });
  });

  describe('settled ranking (Scores’ places)', () => {
    it('ranks only on the holes every ball is done with', () => {
      // Hole 1 done by all: A level, B +1, C +2. On hole 2 C holes in one (−2), A and B still to play.
      const state = play([firstHole, allAtTee(2), holeOut(2, 'C', 0)]);
      expect(state.ranking.map((r) => [r.ball, r.rank])).toEqual([
        ['A', 1],
        ['C', 1],
        ['B', 3],
      ]);
      expect(state.settledRanking.map((r) => [r.ball, r.rank, r.vsPar])).toEqual([
        ['A', 1, 0],
        ['B', 2, 1],
        ['C', 3, 2],
      ]);
    });

    it('takes the hole in once the last ball is done with it', () => {
      const state = play([
        firstHole,
        allAtTee(2),
        holeOut(2, 'C', 0),
        holeOut(2, 'A', 3),
        holeOut(2, 'B', 3),
      ]);
      expect(state.settledRanking.map((r) => [r.ball, r.rank, r.vsPar])).toEqual([
        ['A', 1, 0],
        ['C', 1, 0],
        ['B', 3, 1],
      ]);
    });

    it('ties everyone before any hole is done', () => {
      const state = play([allAtTee(1), holeOut(1, 'A', 2)]);
      expect(state.settledRanking.map((r) => r.rank)).toEqual([1, 1, 1]);
    });
  });

  describe('round end', () => {
    const fullRound = [
      firstHole,
      allAtTee(2),
      holeOut(2, 'A', 3),
      holeOut(2, 'B', 3),
      holeOut(2, 'C', 3),
      allAtTee(3),
      holeOut(3, 'A', 4),
      holeOut(3, 'B', 4),
    ];

    it('is still playing while a ball has not finished the last hole', () => {
      const state = play(fullRound);
      expect(state.status).toBe('playing');
      expect(state.currentHole).toBe(3);
      expect(state.activeBall).toBe('C');
    });

    it('ends when every ball has finished the last hole', () => {
      const state = play([fullRound, holeOut(3, 'C', 4)]);
      expect(state.status).toBe('ended');
      expect(state.activeBall).toBeNull();
      expect(state.currentHole).toBeNull();
      expect(state.upNext).toEqual([]);
      expect(state.ranking.map((r) => [r.ball, r.total, r.vsPar])).toEqual([
        ['A', 9, 0],
        ['B', 10, 1],
        ['C', 11, 2],
      ]);
    });

    it('counts a ball capped on the last hole as finished', () => {
      const cap4: GameRules = { strokeCap: 4 };
      const four = Array.from({ length: 4 }, () => stroke(3, 'C'));
      expect(play([fullRound, four], { rules: cap4 }).status).toBe('ended');
    });

    it('ends when the round service ends it, even with a ball still on the course', () => {
      const state = play([fullRound, stroke(3, 'C'), ended()]);
      expect(state.status).toBe('ended');
      expect(state.activeBall).toBeNull();
      expect(holeOf(state, 'C', 3)).toMatchObject({ strokes: 1, counted: false });
    });

    it('has the balls out until the round service ends the round', () => {
      expect(play([]).ballsReturned).toBe(false);
      expect(play([fullRound, holeOut(3, 'C', 4)]).ballsReturned).toBe(false);
      expect(play([fullRound, holeOut(3, 'C', 4), ended()]).ballsReturned).toBe(true);
      expect(play([fullRound, ended()]).ballsReturned).toBe(true);
    });

    it('ignores sensor events after the end, but still takes names', () => {
      const state = play([firstHole, ended(), tee(2, 'A'), stroke(2, 'A'), named('A', 'Sam')]);
      expect(holeOf(state, 'A', 2).strokes).toBe(0);
      expect(playerOf(state, 'A').name).toBe('Sam');
    });
  });

  describe('event order and duplicates', () => {
    // OPEN: Event order and duplicates
    const events = sequence([firstHole, allAtTee(2), stroke(2, 'C'), fix(1, 'B', 2)]);

    it('gives the same state whatever order the events arrive in', () => {
      const shuffled = [...events].reverse();
      const swapped = [...events.slice(5), ...events.slice(0, 5)];
      const expected = gameState(round, events, rules);
      expect(gameState(round, shuffled, rules)).toEqual(expected);
      expect(gameState(round, swapped, rules)).toEqual(expected);
    });

    it('applies an event delivered twice only once', () => {
      const withRepeats = [...events, events[3], events[4], events.at(-1)!];
      expect(gameState(round, withRepeats, rules)).toEqual(gameState(round, events, rules));
    });

    it('does not change the events it is given', () => {
      const shuffled = [...events].reverse();
      const copy = JSON.parse(JSON.stringify(shuffled));
      gameState(round, shuffled, rules);
      expect(shuffled).toEqual(copy);
    });
  });

  describe('unknown balls and holes', () => {
    it('ignores events for a ball or a hole that is not in the round', () => {
      const state = play([allAtTee(1), stroke(1, 'Z'), holed(1, 'Z'), stroke(9, 'A'), tee(9, 'B')]);
      expect(state.scores).toEqual(play([allAtTee(1)]).scores);
      expect(state.activeBall).toBe('A');
    });
  });
});
