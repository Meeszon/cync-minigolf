import { gameState, type Round, type RoundEvent, type ScoreField } from '@/domain';

import {
  fieldRankLabel,
  fitFor,
  podiumHeight,
  headlineOf,
  leaderboardOf,
  ordinal,
  parLabel,
  podiumOf,
  resultsView,
  type ResultsPlayer,
} from './results-view';

type Unsequenced = RoundEvent extends infer E
  ? E extends RoundEvent
    ? Omit<E, 'seq'>
    : never
  : never;

const colours = ['Blue', 'Red', 'Pink', 'Purple', 'Orange', 'Green'];
const names = ['Mike', 'Brittany', 'Kaitlyn', 'Tyler', 'Jess', 'Dave'];

function roundOf(balls: number, pars: number[]): Round {
  return {
    joinCode: '1234',
    course: { holes: pars.map((par, i) => ({ number: i + 1, par })) },
    balls: colours.slice(0, balls).map((c) => ({ id: c.toLowerCase(), colorName: c })),
  };
}

/** A finished round: `cards[ball][hole]` strokes, everyone named. */
function finished(cards: number[][], pars = cards[0].map(() => 3)) {
  const round = roundOf(cards.length, pars);
  const events: Unsequenced[] = [];
  round.balls.forEach((b, i) => events.push({ type: 'playerNamed', ball: b.id, name: names[i] }));
  pars.forEach((_, h) => {
    round.balls.forEach((b, i) => {
      for (let s = 0; s < cards[i][h]; s++)
        events.push({ type: 'stroke', hole: h + 1, ball: b.id });
      events.push({ type: 'ballHoled', hole: h + 1, ball: b.id });
    });
  });
  const sequenced = events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent);
  return { round, game: gameState(round, sequenced, { strokeCap: 9 }) };
}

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

describe('Results', () => {
  describe('the players', () => {
    it('come best first, with their names, totals and the ball’s colour', () => {
      const { round, game } = finished([
        [3, 3, 3],
        [2, 2, 3],
        [4, 3, 4],
      ]);
      const view = resultsView(game, round, { you: 'blue', field: null });
      expect(view.players.map((p) => [p.name, p.place, p.total, p.vsPar])).toEqual([
        ['Brittany', 1, 7, -2],
        ['Mike', 2, 9, 0],
        ['Kaitlyn', 3, 11, 2],
      ]);
      expect(view.players[1]).toMatchObject({ initial: 'M', fill: '#6EB0F5', you: true });
      expect(view.headline).toBe('Brittany takes it!');
    });

    it('share a place when tied, and the headline says so', () => {
      const { round, game } = finished([
        [2, 3],
        [3, 2],
        [4, 4],
      ]);
      const view = resultsView(game, round, { you: null, field: null });
      expect(view.players.map((p) => p.place)).toEqual([1, 1, 3]);
      expect(view.headline).toBe('It’s a tie!');
      expect(headlineOf([player(1, 'A'), player(1, 'B'), player(1, 'C')])).toBe('It’s a tie!');
    });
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
  });

  describe('the race (against par)', () => {
    it('runs every player from level at the tee, hole by hole', () => {
      const { round, game } = finished(
        [
          [3, 3, 3],
          [2, 2, 3],
        ],
        [3, 3, 3],
      );
      const race = resultsView(game, round, { you: null, field: null }).race;
      expect(race.holes).toBe(3);
      // Worst first, so the winner's line is drawn last (on top).
      expect(race.lines.map((l) => l.ball)).toEqual(['blue', 'red']);
      expect(race.lines[1].vsPar).toEqual([0, -1, -2, -2]);
      expect(race.lines[1].totals).toEqual([0, 2, 4, 7]);
    });

    it('spans at least 4 (9 holes) or 6 (18) round par, on a grid step that fits', () => {
      const { round, game } = finished([
        [3, 3],
        [3, 4],
      ]);
      const race = resultsView(game, round, { you: null, field: null }).race;
      expect([race.lo, race.hi, race.step]).toEqual([-2, 2, 1]);
      expect(race.grid.map((g) => g.label)).toEqual(['−2', '−1', 'Par', '+1', '+2']);
    });

    it('words the axis with a real minus', () => {
      expect([parLabel(-3), parLabel(0), parLabel(4)]).toEqual(['−3', 'Par', '+4']);
    });
  });

  describe('the leaderboard', () => {
    const field: ScoreField = {
      days: 30,
      totals: [
        { strokes: 18, players: 1 },
        { strokes: 20, players: 10 },
        { strokes: 22, players: 40 },
        { strokes: 24, players: 30 },
        { strokes: 26, players: 10 },
        { strokes: 30, players: 9 },
      ],
    };

    it('places each total in the field, and marks yours', () => {
      const players = [player(1, 'A', { total: 19 }), player(2, 'B', { total: 23, you: true })];
      const board = leaderboardOf(field, players);
      expect(board.size).toBe(100);
      expect(board.flags.map((f) => [f.total, f.place, f.label])).toEqual([
        [23, 52, 'You · #52'],
        [19, 2, '2nd'],
      ]);
      expect(board.axisLabel).toBe('Total strokes · 100 players');
      expect(board.intro).toBe('Everyone here in the last 30 days.');
    });

    it('stacks players on the same total on one flag, yours on top', () => {
      const players = [player(1, 'A', { total: 22 }), player(1, 'B', { total: 22, you: true })];
      const board = leaderboardOf(field, players);
      expect(board.flags).toHaveLength(1);
      expect(board.flags[0].players.map((p) => p.name)).toEqual(['B', 'A']);
    });

    it('bins the field from lo to hi, folding the tails into the ends', () => {
      const board = leaderboardOf(field, [player(1, 'A', { total: 22 })]);
      expect(board.bins).toHaveLength(board.hi - board.lo + 1);
      expect(board.bins.reduce((a, b) => a + b, 0)).toBe(100);
      expect(board.ticks.every((t) => t % 5 === 0 && t >= board.lo && t <= board.hi)).toBe(true);
    });

    it('reaches past the group’s best and worst totals', () => {
      const board = leaderboardOf(field, [
        player(1, 'A', { total: 5 }),
        player(2, 'B', { total: 60 }),
      ]);
      expect(board.lo).toBeLessThanOrEqual(4);
      expect(board.hi).toBeGreaterThanOrEqual(61);
    });
  });

  it('words places in the field', () => {
    expect([1, 2, 3, 4, 11, 21, 1284].map(fieldRankLabel)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '#4',
      '#11',
      '#21',
      '#1,284',
    ]);
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '23rd',
      '101st',
    ]);
  });
});
