import { gameState, type BallId, type Round, type RoundEvent } from '@/domain';

import { t } from '@/copy';

import { cellOf, heatOf, scoresView } from './scores-view';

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

type Step =
  | ['tee' | 'stroke' | 'holed', number, BallId]
  | ['named', BallId, string]
  | ['fix', number, BallId, number]
  | ['ended'];

function events(steps: Step[]): RoundEvent[] {
  return steps.map((s, i) => {
    const seq = i + 1;
    if (s[0] === 'named') return { type: 'playerNamed', ball: s[1], name: s[2], seq };
    if (s[0] === 'fix') return { type: 'scoreFixed', hole: s[1], ball: s[2], strokes: s[3], seq };
    if (s[0] === 'ended') return { type: 'roundEnded', seq };
    const type = s[0] === 'tee' ? 'ballAtTee' : s[0] === 'holed' ? 'ballHoled' : 'stroke';
    return { type, hole: s[1], ball: s[2], seq } as RoundEvent;
  });
}

function view(...steps: Step[]) {
  return scoresView(gameState(round, events(steps), { strokeCap: 9 }), round, t().scores);
}

const holeOut = (hole: number, ball: BallId, n: number): Step[] => [
  ...Array.from({ length: n }, (): Step => ['stroke', hole, ball]),
  ['holed', hole, ball],
];

const firstHole: Step[] = [
  ['tee', 1, 'blue'],
  ...holeOut(1, 'blue', 2),
  ...holeOut(1, 'red', 3),
  ...holeOut(1, 'pink', 1),
];

const cells = (v: ReturnType<typeof view>, hole: number) =>
  v.rows[hole - 1].cells.map((c) => `${c.state}:${c.strokes ?? ''}`);

describe('scoresView', () => {
  it('a column per player in turn order, a row per hole', () => {
    const v = view(['named', 'red', 'sam'], ['tee', 1, 'blue']);
    expect(v.columns.map((c) => [c.name, c.initial])).toEqual([
      ['Blue', 'B'],
      ['sam', 'S'],
      ['Pink', 'P'],
    ]);
    expect(v.rows.map((r) => r.hole)).toEqual([1, 2, 3]);
    expect(v.holes).toBe(3);
    expect(v.current).toBe(1);
  });

  it('the hole being played: the live ball in a dashed tile even at 0, the rest empty', () => {
    const v = view(['tee', 1, 'blue']);
    expect(cells(v, 1)).toEqual(['playing:0', 'empty:', 'empty:']);
    expect(v.rows[0]).toMatchObject({ current: true, later: false });
    expect(v.rows[1]).toMatchObject({ current: false, later: true });
    expect(cells(v, 2)).toEqual(['empty:', 'empty:', 'empty:']);
    expect(v.columns[0].active).toBe(true);
  });

  it('finished holes show their strokes; the hole being played the count so far', () => {
    const v = view(...firstHole, ['stroke', 2, 'blue']);
    expect(cells(v, 1)).toEqual(['done:2', 'done:3', 'done:1']);
    expect(cells(v, 2)).toEqual(['playing:1', 'empty:', 'empty:']);
    expect(v.rows[0]).toMatchObject({ current: false, later: false });
    expect(v.current).toBe(2);
  });

  it('totals: vs par so far from the game state, faded for whoever still has to play', () => {
    const v = view(...firstHole, ...holeOut(2, 'blue', 2), ['stroke', 2, 'red']);
    expect(v.columns.map((c) => [c.vsPar, c.pending])).toEqual([
      ['−1', false],
      ['+1', true],
      ['−1', true],
    ]);
  });

  it('places only count holes everyone is done with, so going first never puts you ahead', () => {
    const v = view(...firstHole, ...holeOut(2, 'blue', 1));
    expect(v.columns.map((c) => [c.name, c.place, c.first])).toEqual([
      ['Blue', '2nd', false],
      ['Red', '3rd', false],
      ['Pink', '1st', true],
    ]);
  });

  it('ties share a place', () => {
    const v = view(['tee', 1, 'blue']);
    expect(v.columns.map((c) => c.place)).toEqual(['1st', '1st', '1st']);
    expect(v.columns.every((c) => c.first)).toBe(true);
  });

  it('marks a fixed score', () => {
    const v = view(...firstHole, ['fix', 1, 'red', 4]);
    expect(v.rows[0].cells[1]).toMatchObject({ state: 'done', strokes: 4, fixed: true });
    expect(v.rows[0].cells[0].fixed).toBe(false);
  });

  it('a skipped hole shows a dash and is said as skipped; a hole not reached stays empty', () => {
    const v = view(['tee', 1, 'blue'], ...holeOut(1, 'blue', 2), ['tee', 2, 'red']);
    expect(v.rows[0].cells[1]).toMatchObject({ state: 'skipped', strokes: null, label: '–' });
    expect(v.rows[2].cells[1]).toMatchObject({ state: 'empty', label: null });
    expect(v.rows[0].accessibilityLabel).toMatch(/^Hole 1, being played: Blue 2, Red skipped,/);
  });

  it('a score at the cap is marked and said as capped, with vs par too', () => {
    const capped = [['tee', 1, 'blue'], ...holeOut(1, 'blue', 9)] as Step[];
    const v = view(...capped);
    expect(v.rows[0].cells[0]).toMatchObject({ state: 'done', label: '9', capped: true });
    expect(v.rows[0].cells[1].capped).toBe(false);
    expect(v.rows[0].accessibilityLabel).toBe(
      'Hole 1, being played: Blue 9, cap reached, Red 0 so far, Pink not played',
    );
    const vsPar = scoresView(
      gameState(round, events(capped), { strokeCap: 9 }),
      round,
      t().scores,
      {
        vsPar: true,
      },
    );
    expect(vsPar.rows[0].accessibilityLabel).toMatch(
      /^Hole 1, being played: Blue 7 over par, cap reached,/,
    );
  });

  it('after the round: no current hole, no band, nobody faded or live', () => {
    const v = view(...firstHole, ['ended']);
    expect(v.current).toBeNull();
    expect(v.rows.every((r) => !r.current && !r.later)).toBe(true);
    expect(v.columns.every((c) => !c.active && !c.pending)).toBe(true);
    expect(v.accessibilityLabel).toBe('Scorecard, 3 holes');
  });

  it('says each row and column for VoiceOver', () => {
    const v = view(...firstHole, ['stroke', 2, 'blue']);
    expect(v.rows[1].accessibilityLabel).toBe(
      'Hole 2, being played: Blue 1 so far, Red not played, Pink not played',
    );
    expect(v.columns[2].accessibilityLabel).toBe(
      'Pink, 1 under par, 1 stroke, still to play hole 2, 1st',
    );
  });

  it('a done tile shows its strokes, heated by them: 1 the brightest, 5 and up the darkest', () => {
    const v = view(...firstHole);
    expect(v.rows[0].cells.map((c) => [c.label, c.heat])).toEqual([
      ['2', 2],
      ['3', 3],
      ['1', 1],
    ]);
  });

  it('vs par: a done tile shows strokes − par and is heated by it; a live tile keeps its count', () => {
    const v = scoresView(
      gameState(round, events([...firstHole, ['stroke', 2, 'blue']]), { strokeCap: 9 }),
      round,
      t().scores,
      { vsPar: true },
    );
    expect(v.rows[0].cells.map((c) => [c.label, c.heat])).toEqual([
      ['E', 3],
      ['+1', 4],
      ['−1', 2],
    ]);
    expect(v.rows[1].cells[0]).toMatchObject({ state: 'playing', label: '1', heat: null });
    expect(v.rows[0].accessibilityLabel).toBe(
      'Hole 1: Blue even par, Red 1 over par, Pink 1 under par',
    );
    expect(v.rows[0].signature).not.toBe(
      view(...firstHole, ['stroke', 2, 'blue']).rows[0].signature,
    );
  });

  it('only rows up to the hole being played can be opened to fix, and none after the round', () => {
    expect(view(...firstHole).rows.map((r) => r.fixable)).toEqual([true, true, false]);
    expect(view(...firstHole, ['ended']).rows.every((r) => !r.fixable)).toBe(true);
  });

  it('changes a row’s signature only when the row changes', () => {
    const before = view(...firstHole, ['stroke', 2, 'blue']);
    const after = view(...firstHole, ['stroke', 2, 'blue'], ['stroke', 2, 'blue']);
    expect(after.rows[0].signature).toBe(before.rows[0].signature);
    expect(after.rows[1].signature).not.toBe(before.rows[1].signature);
  });
});

describe('cellOf', () => {
  const score = (strokes: number, finish: 'holed' | 'left' | null) => ({
    hole: 1,
    par: 2,
    strokes,
    sensed: strokes,
    finish,
    counted: finish !== null && strokes > 0,
    capped: false,
    holeInOne: false,
    fixed: false,
  });

  it('reads each case', () => {
    expect(cellOf(undefined, false)).toBe('empty');
    expect(cellOf(score(3, 'holed'), false)).toBe('done');
    expect(cellOf(score(0, 'left'), false)).toBe('skipped');
    expect(cellOf(score(2, 'left'), false)).toBe('done');
    expect(cellOf(score(0, null), true)).toBe('playing');
    expect(cellOf(score(2, null), false)).toBe('playing');
    expect(cellOf(score(0, null), false)).toBe('empty');
  });
});

describe('heatOf', () => {
  it('heats by strokes, or by vs par from −2 (1) to +2 and over (5)', () => {
    expect([1, 2, 3, 4, 5, 9].map((n) => heatOf(n, 3, false))).toEqual([1, 2, 3, 4, 5, 5]);
    expect([1, 2, 3, 4, 5, 9].map((n) => heatOf(n, 3, true))).toEqual([1, 2, 3, 4, 5, 5]);
    expect([1, 2, 3, 4].map((n) => heatOf(n, 2, true))).toEqual([2, 3, 4, 5]);
    expect(heatOf(1, 4, true)).toBe(1);
  });
});
