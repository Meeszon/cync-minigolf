import type { ResultsPlayer } from '@/domain';

import { fitFor, podiumHeight, podiumOf, revealTurns } from './podium-view';

const names = ['Mike', 'Brittany', 'Kaitlyn', 'Tyler', 'Jess', 'Dave'];

const player = (
  place: number,
  name: string,
  extra: Partial<ResultsPlayer> = {},
): ResultsPlayer => ({
  ball: name.toLowerCase(),
  name,
  initial: name[0],
  fill: '#fff',
  place,
  total: 20 + place,
  vsPar: place,
  you: false,
  ...extra,
});

describe('the podium', () => {
  const six = [1, 2, 3, 4, 5, 6].map((n) => player(n, names[n - 1]));

  it('puts second on the left, first in the middle and third on the right', () => {
    const podium = podiumOf(six.slice(0, 4));
    expect(podium.columns.map((c) => c.player.name)).toEqual(['Brittany', 'Mike', 'Kaitlyn']);
    expect(podium.rest.map((p) => p.name)).toEqual(['Tyler']);
  });

  it('sizes the blocks by place (first full, second .72, third .54) and by group size', () => {
    const [second, first, third] = podiumOf(six.slice(0, 4)).columns;
    expect(first).toMatchObject({
      height: 156,
      face: 88,
      ring: 4,
      number: 48,
      width: 112,
      winner: true,
      pad: 18,
    });
    expect(second).toMatchObject({
      height: 112,
      face: 68,
      ring: 3,
      number: 32,
      width: 104,
      pad: 13,
    });
    expect(third).toMatchObject({ height: 84, pad: 10 });
    const crowd = podiumOf(six);
    expect(crowd.rowHeight).toBe(46);
    expect(crowd.crownWidth).toBe(30);
    expect(crowd.columns[1].face).toBe(76);
  });

  it('has two columns for two players, the winner on the right', () => {
    const podium = podiumOf(six.slice(0, 2));
    expect(podium.columns.map((c) => c.player.name)).toEqual(['Brittany', 'Mike']);
    expect(podium.columns[1]).toMatchObject({ face: 104, width: 132, height: 176 });
    expect(podium.rest).toEqual([]);
  });

  it('gives tied players the same block, number and crown', () => {
    const tied = [player(1, 'A'), player(1, 'B'), player(3, 'C')];
    const [left, middle, right] = podiumOf(tied).columns;
    expect(left).toMatchObject({ winner: true, height: middle.height, number: 48 });
    expect(right).toMatchObject({ winner: false, height: Math.round(168 * 0.54) });
  });

  it('fits the step on a short screen by taking points off the blocks', () => {
    const room = podiumHeight(podiumOf(six), 34) - 30;
    const fit = fitFor(six, 34, room);
    expect(fit).toBe(30);
    expect(podiumHeight(podiumOf(six, fit), 34)).toBeLessThanOrEqual(room);
    expect(fitFor(six, 34, 2000)).toBe(0);
  });

  it('takes points off the blocks on a short screen, never below 55%', () => {
    expect(podiumOf(six.slice(0, 3), 20).columns[1].height).toBe(148);
    expect(podiumOf(six.slice(0, 3), 500).columns[1].height).toBe(Math.round(168 * 0.55));
  });

  it.each([5, 6])('fits %d players on a 375 × 667 phone, also with larger text', (count) => {
    const players = six.slice(0, count);
    const room = 432;
    for (const textScale of [1, 1.2]) {
      const podium = podiumOf(players, fitFor(players, 34, room, textScale));
      expect(podiumHeight(podium, 34, textScale)).toBeLessThanOrEqual(room);
      expect(podium.rowHeight).toBeGreaterThanOrEqual(36);
    }
  });

  it('starts the reveal at once with a tie, the best place last', () => {
    const turns = (...places: number[]) =>
      revealTurns(podiumOf(places.map((p, i) => player(p, names[i]))).columns);
    expect(turns(1, 2, 3)).toEqual([1, 2, 0]);
    expect(turns(1, 1, 1)).toEqual([0, 0, 0]);
    expect(turns(1, 1, 3)).toEqual([1, 1, 0]);
    expect(turns(1, 1)).toEqual([0, 0]);
  });
});
