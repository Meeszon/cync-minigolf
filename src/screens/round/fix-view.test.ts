import { gameState, type BallId, type GameState, type Round, type RoundEvent } from '@/domain';

import {
  bumpDraft,
  clampHole,
  draftKey,
  fixesToSend,
  fixLimits,
  fixRange,
  fixView,
  restoreBall,
  type FixDraft,
} from './fix-view';

const round: Round = {
  joinCode: '1234',
  course: {
    holes: [
      { number: 1, par: 2 },
      { number: 2, par: 3 },
      { number: 3, par: 3 },
    ],
  },
  balls: [
    { id: 'blue', colorName: 'Blue' },
    { id: 'red', colorName: 'Red' },
    { id: 'pink', colorName: 'Pink' },
  ],
};
const cap = 9;

type Step =
  | ['tee' | 'stroke' | 'holed', number, BallId]
  | ['fix', number, BallId, number]
  | ['named', BallId, string]
  | ['ended'];

function play(...steps: Step[]): GameState {
  const events: RoundEvent[] = steps.map((s, i) => {
    const seq = i + 1;
    if (s[0] === 'named') return { type: 'playerNamed', ball: s[1], name: s[2], seq };
    if (s[0] === 'ended') return { type: 'roundEnded', seq };
    if (s[0] === 'fix') return { type: 'scoreFixed', hole: s[1], ball: s[2], strokes: s[3], seq };
    const type = s[0] === 'tee' ? 'ballAtTee' : s[0] === 'holed' ? 'ballHoled' : 'stroke';
    return { type, hole: s[1], ball: s[2], seq } as RoundEvent;
  });
  return gameState(round, events, { strokeCap: cap });
}

const holeOut = (hole: number, ball: BallId, strokes: number): Step[] => [
  ...Array.from({ length: strokes }, (): Step => ['stroke', hole, ball]),
  ['holed', hole, ball],
];
const allAtTee = (hole: number): Step[] => round.balls.map((b): Step => ['tee', hole, b.id]);

/** Hole 1 done (blue 2, red 3, pink 4); on hole 2 blue has played 1 and is live. */
const midRound = (...more: Step[]) =>
  play(
    ...allAtTee(1),
    ...holeOut(1, 'blue', 2),
    ...holeOut(1, 'red', 3),
    ...holeOut(1, 'pink', 4),
    ...allAtTee(2),
    ['stroke', 2, 'blue'],
    ...more,
  );

const view = (game: GameState, hole: number, draft: FixDraft = {}) =>
  fixView(game, round, { hole, draft, cap });

describe('fixRange and clampHole', () => {
  it('runs from the first hole to the one being played', () => {
    expect(fixRange(midRound(), round)).toEqual({ first: 1, last: 2 });
  });

  it('after the round, to the last hole played', () => {
    const game = play(...allAtTee(1), ...holeOut(1, 'blue', 2), ['stroke', 2, 'blue'], ['ended']);
    expect(fixRange(game, round)).toEqual({ first: 1, last: 2 });
  });

  it('holds a hole to the range', () => {
    const range = { first: 1, last: 4 };
    expect(clampHole(2, range)).toBe(2);
    expect(clampHole(0, range)).toBe(1);
    expect(clampHole(5, range)).toBe(4);
  });
});

describe('fixLimits', () => {
  const score = (strokes: number, finish: 'holed' | 'left' | null) => ({
    hole: 1,
    par: 2,
    strokes,
    finish,
    counted: finish !== null && strokes > 0,
    holeInOne: false,
    fixed: false,
  });

  it('a finished hole: 1 to the cap', () => {
    expect(fixLimits(score(3, 'holed'), false, cap)).toEqual({ editable: true, min: 1, max: 9 });
  });

  it('a skipped hole can be filled in (from a dash to 1 and up)', () => {
    expect(fixLimits(score(0, 'left'), false, cap)).toEqual({ editable: true, min: 1, max: 9 });
  });

  it('the hole being played: 0 to the cap, for the live ball or one counted out of turn', () => {
    expect(fixLimits(score(0, null), true, cap)).toEqual({ editable: true, min: 0, max: 9 });
    expect(fixLimits(score(2, null), false, cap)).toEqual({ editable: true, min: 0, max: 9 });
  });

  it('a ball still to play the hole: nothing to fix', () => {
    expect(fixLimits(score(0, null), false, cap).editable).toBe(false);
    expect(fixLimits(undefined, false, cap).editable).toBe(false);
  });
});

describe('fixView', () => {
  it('the hole being played: the live ball from 0, the others still to play it as dashes', () => {
    const v = view(midRound(), 2);
    expect(v).toMatchObject({ hole: 2, first: 1, last: 2, caption: 'swipeBack' });
    expect(v.cells.map((c) => c.strokes)).toEqual([1, null, null]);
    expect(v.cells.map((c) => c.limits.editable)).toEqual([true, false, false]);
    expect(v.cells[0].limits.min).toBe(0);
  });

  it('an earlier hole: every finished score, from 1', () => {
    const v = view(midRound(), 1);
    expect(v).toMatchObject({ hole: 1, caption: 'steppers' });
    expect(v.cells.map((c) => c.strokes)).toEqual([2, 3, 4]);
    expect(v.cells.every((c) => c.limits.editable && c.limits.min === 1)).toBe(true);
  });

  it('on hole 1 there is no earlier hole to point at', () => {
    const v = view(play(...allAtTee(1), ['stroke', 1, 'blue']), 1);
    expect(v.caption).toBe('steppers');
  });

  it('after the round no hole is being played', () => {
    const game = play(...allAtTee(1), ...holeOut(1, 'blue', 2), ['ended']);
    const v = view(game, 1);
    expect(v.caption).toBe('steppers');
    expect(v.cards.some((c) => c.now)).toBe(false);
  });

  it('shows the draft over the game, held to its limits, with Back to the game’s count', () => {
    const draft = { [draftKey('red', 1)]: 2, [draftKey('pink', 1)]: 40 };
    const v = view(midRound(['named', 'red', 'Sam']), 1, draft);
    expect(v.cells.map((c) => c.strokes)).toEqual([2, 2, 9]);
    expect(v.cells.map((c) => c.changed)).toEqual([false, true, true]);
    expect(v.cells.map((c) => c.back)).toEqual(['2', '3', '4']);
    expect(v.cells[1].backLabel).toBe('Undo Sam’s fix, back to 3');
    expect(v.cells[1].accessibilityLabel).toBe('Sam, hole 1: 2 strokes, changed');
    expect(v.caption).toBe('changed');
  });

  it('a draft equal to the game is no change', () => {
    const v = view(midRound(), 1, { [draftKey('red', 1)]: 3 });
    expect(v.cells[1].changed).toBe(false);
    expect(v.caption).toBe('steppers');
  });

  it('a score a phone fixed is no change here, and dots its card', () => {
    const v = view(midRound(['fix', 1, 'pink', 3]), 1);
    expect(v.cells.map((c) => c.changed)).toEqual([false, false, false]);
    expect(v.cells[2].strokes).toBe(3);
    expect(v.cards.map((c) => c.fixed)).toEqual([true, false, false]);
  });

  it('a skipped hole shows a dash that can be filled in, and goes back to no score', () => {
    // Blue went on to hole 2 without playing hole 1.
    const game = play(['tee', 1, 'blue'], ['tee', 1, 'red'], ['tee', 2, 'blue']);
    const cell = view(game, 1, { [draftKey('blue', 1)]: 1 }).cells[0];
    expect(view(game, 1).cells[0]).toMatchObject({
      strokes: null,
      value: 0,
      limits: { editable: true, min: 1 },
    });
    expect(cell).toMatchObject({ strokes: 1, changed: true, back: null });
    expect(cell.backLabel).toBe('Undo Blue’s fix, back to no score');
  });

  it('the live ball at 0 goes back to 0, not to no score', () => {
    const game = play(...allAtTee(1), ['stroke', 1, 'blue']);
    const cell = view(game, 1, { [draftKey('blue', 1)]: 3 }).cells[0];
    expect(cell).toMatchObject({ strokes: 3, back: '1' });
    const fresh = play(...allAtTee(1));
    expect(view(fresh, 1, { [draftKey('blue', 1)]: 1 }).cells[0].back).toBe('0');
  });

  it('cards: played holes reachable, the hole being played is Now, a pending change dots it', () => {
    const v = view(midRound(), 1, { [draftKey('red', 1)]: 5 });
    expect(v.cards).toEqual([
      { hole: 1, reachable: true, now: false, fixed: true, caption: 'changed' },
      { hole: 2, reachable: true, now: true, fixed: false, caption: 'swipeBack' },
      { hole: 3, reachable: false, now: false, fixed: false, caption: 'steppers' },
    ]);
  });

  it('follows the names in the game', () => {
    const v = view(midRound(['named', 'red', 'sam']), 1);
    expect(v.cells[1]).toMatchObject({ name: 'sam', initial: 'S' });
  });

  it('holds a hole past the range to the hole being played', () => {
    expect(view(midRound(), 3).hole).toBe(2);
  });
});

describe('bumpDraft', () => {
  const bump = (game: GameState, draft: FixDraft, ball: BallId, hole: number, delta: number) =>
    bumpDraft(game, draft, { ball, hole, delta, cap });

  it('steps from the game’s score and keeps the step in the draft', () => {
    const game = midRound();
    const once = bump(game, {}, 'red', 1, 1);
    expect(once).toEqual({ [draftKey('red', 1)]: 4 });
    expect(bump(game, once, 'red', 1, -1)).toEqual({ [draftKey('red', 1)]: 3 });
  });

  it('stops at the limits (the same draft back, so nothing redraws)', () => {
    const game = midRound();
    const atMin = bump(game, {}, 'blue', 2, -1);
    expect(atMin).toEqual({ [draftKey('blue', 2)]: 0 });
    expect(bump(game, atMin, 'blue', 2, -1)).toBe(atMin);
    const atCap = { [draftKey('red', 1)]: 9 };
    expect(bump(game, atCap, 'red', 1, 1)).toBe(atCap);
    const none = {};
    expect(bump(game, none, 'blue', 1, -1)).toEqual({ [draftKey('blue', 1)]: 1 });
  });

  it('leaves a score that cannot be fixed alone', () => {
    const draft = {};
    expect(bump(midRound(), draft, 'red', 2, 1)).toBe(draft);
  });
});

describe('restoreBall', () => {
  it('drops that ball’s change on that hole only', () => {
    const draft = { [draftKey('red', 1)]: 2, [draftKey('red', 2)]: 4, [draftKey('blue', 1)]: 0 };
    expect(restoreBall(draft, 'red', 1)).toEqual({
      [draftKey('red', 2)]: 4,
      [draftKey('blue', 1)]: 0,
    });
  });

  it('hands the same draft back when there is nothing to drop', () => {
    const draft = { [draftKey('red', 1)]: 2 };
    expect(restoreBall(draft, 'blue', 1)).toBe(draft);
  });
});

describe('fixesToSend', () => {
  it('sends only the scores that differ from the game', () => {
    const game = midRound();
    const draft = {
      [draftKey('red', 1)]: 2,
      [draftKey('pink', 1)]: 4,
      [draftKey('blue', 2)]: 0,
    };
    expect(fixesToSend(game, draft, cap)).toEqual([
      { hole: 2, ball: 'blue', strokes: 0 },
      { hole: 1, ball: 'red', strokes: 2 },
    ]);
  });

  it('holds a draft to the limits as they are when the picker closes', () => {
    // Blue set to 0 while playing hole 2, then it holed: a finished hole keeps at least 1.
    const draft = { [draftKey('blue', 2)]: 0 };
    const game = midRound(['stroke', 2, 'blue'], ['holed', 2, 'blue']);
    expect(fixesToSend(game, draft, cap)).toEqual([{ hole: 2, ball: 'blue', strokes: 1 }]);
  });

  it('drops a draft for a score that can no longer be fixed', () => {
    expect(fixesToSend(midRound(), { [draftKey('red', 3)]: 2 }, cap)).toEqual([]);
  });
});
