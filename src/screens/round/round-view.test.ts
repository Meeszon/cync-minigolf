import { gameState, type BallId, type Round, type RoundEvent } from '@/domain';

import { navLabel, roundView } from './round-view';

const round: Round = {
  joinCode: '1234',
  course: {
    holes: [
      { number: 1, par: 2 },
      { number: 2, par: 3 },
    ],
  },
  balls: [
    { id: 'blue', colorName: 'Blue' },
    { id: 'red', colorName: 'Red' },
    { id: 'pink', colorName: 'Pink' },
  ],
};

type Step =
  | ['tee' | 'stroke' | 'holed', number, BallId]
  | ['fix', number, BallId, number]
  | ['named', BallId, string]
  | ['joined', BallId];

function play(...steps: Step[]) {
  const events: RoundEvent[] = steps.map((s, i) => {
    const seq = i + 1;
    if (s[0] === 'named') return { type: 'playerNamed', ball: s[1], name: s[2], seq };
    if (s[0] === 'joined') return { type: 'playerJoined', ball: s[1], seq };
    if (s[0] === 'fix') return { type: 'scoreFixed', hole: s[1], ball: s[2], strokes: s[3], seq };
    const type = s[0] === 'tee' ? 'ballAtTee' : s[0] === 'holed' ? 'ballHoled' : 'stroke';
    return { type, hole: s[1], ball: s[2], seq } as RoundEvent;
  });
  return roundView(gameState(round, events, { strokeCap: 9 }), round);
}

describe('roundView', () => {
  it('says a hole in one on this hole in its row (the walkthrough reads it out)', () => {
    const view = play(['tee', 1, 'blue'], ['holed', 1, 'blue'], ['stroke', 1, 'red']);
    expect(view.rows[0].valueLabel).toBe('hole in one, 1 stroke this hole');
    expect(view.rows[1].valueLabel).toBe('putting now, 1 stroke');
  });

  it('marks a score at the cap and says the cap was reached', () => {
    const nine = Array.from({ length: 9 }, (): Step => ['stroke', 1, 'blue']);
    const view = play(['tee', 1, 'blue'], ...nine);
    expect(view.rows[0]).toMatchObject({ value: '9', capped: true, done: true });
    expect(view.rows[0].valueLabel).toBe('9 strokes this hole, cap reached');
    expect(view.rows[1].capped).toBe(false);
  });

  it('marks a fixed score on this hole with the dot, and only a count that shows', () => {
    const view = play(['tee', 1, 'blue'], ['stroke', 1, 'blue'], ['fix', 1, 'blue', 2]);
    expect(view.rows[0]).toMatchObject({ value: '2', marked: true });
    expect(view.rows[1]).toMatchObject({ value: '–', marked: false });
  });

  it('before the round: hole 1, nobody live, every row "–", every ball showing the logo', () => {
    const view = play(['named', 'red', 'Sam']);
    expect(view).toMatchObject({ status: 'notStarted', hole: 1, holes: 2, live: null });
    expect(view.activeRow).toBeNull();
    expect(view.rows.map((r) => r.value)).toEqual(['–', '–', '–']);
    expect(view.rows.map((r) => r.name)).toEqual(['Blue', 'Sam', 'Pink']);
    expect(view.balls.map((b) => b.glyph)).toEqual(['0', '0', '0']);
    expect(navLabel(view)).toBe('Round not started, hole 1 of 2');
  });

  it('once started: the live ball shows its count, the others their initials', () => {
    const view = play(['named', 'red', 'sam'], ['tee', 1, 'blue'], ['stroke', 1, 'blue']);
    expect(view).toMatchObject({ status: 'playing', live: 'blue', next: 'red', liveStrokes: 1 });
    expect(view.liveName).toBe('Blue');
    expect(view.balls.map((b) => b.glyph)).toEqual(['1', 'S', 'P']);
    expect(view.rows[0]).toMatchObject({ value: '1', bold: true, done: false, note: null });
    expect(view.rows[1]).toMatchObject({ value: '–', bold: false, initial: 'S' });
    expect(view.activeRow).toBe(0);
  });

  it('a holed ball: its row dims and shows the hole’s vs par, the turn moves on', () => {
    const view = play(
      ['tee', 1, 'blue'],
      ['stroke', 1, 'blue'],
      ['stroke', 1, 'blue'],
      ['stroke', 1, 'blue'],
      ['holed', 1, 'blue'],
    );
    expect(view.live).toBe('red');
    expect(view.rows[0]).toMatchObject({ value: '3', done: true, note: '+1', bold: false });
    expect(view.rows[1]).toMatchObject({ value: '0', bold: true });
    expect(view.activeRow).toBe(1);
    expect(view.balls[0].glyph).toBe('B');
  });

  it('waiting for the up ball on the tee: named and highlighted, its ball not in the spot yet', () => {
    const steps: Step[] = [
      ['tee', 1, 'blue'],
      ['stroke', 1, 'blue'],
      ['holed', 1, 'blue'],
    ];
    const waiting = play(...steps);
    expect(waiting).toMatchObject({ live: 'red', onTee: false, liveName: 'Red' });
    expect(waiting.activeRow).toBe(1);
    expect(waiting.rows[1].valueLabel).toBe('up next, to put the ball on the tee');
    expect(waiting.balls[1].glyph).toBe('R');

    const teed = play(...steps, ['tee', 1, 'red']);
    expect(teed).toMatchObject({ live: 'red', onTee: true });
    expect(teed.rows[1].valueLabel).toBe('putting now, 0 strokes');
    expect(teed.balls[1].glyph).toBe('0');
  });

  it('a new hole: the rows start again in the order hole 1 was first played', () => {
    const view = play(
      ['tee', 1, 'blue'],
      ['stroke', 1, 'red'],
      ['holed', 1, 'red'],
      ['stroke', 1, 'blue'],
      ['stroke', 1, 'blue'],
      ['holed', 1, 'blue'],
      ['stroke', 1, 'pink'],
      ['holed', 1, 'pink'],
    );
    expect(view.hole).toBe(2);
    expect(view.rows.map((r) => r.key)).toEqual(['red', 'blue', 'pink']);
    expect(view.rows.map((r) => r.value)).toEqual(['0', '–', '–']);
    expect(view.rows.every((r) => !r.done)).toBe(true);
    expect(view.activeRow).toBe(0);
  });
});
