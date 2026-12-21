import { gameState, type Round, type RoundEvent } from '@/domain';

import { homeTarget, resultsView } from './results-view';

type Unsequenced = RoundEvent extends infer E
  ? E extends RoundEvent
    ? Omit<E, 'seq'>
    : never
  : never;

const colours = ['Blue', 'Red', 'Pink', 'Purple', 'Orange', 'Green'];
const names = ['Mike', 'Brittany', 'Kaitlyn', 'Tyler', 'Jess', 'Dave'];

function roundOf(balls: number, pars: number[]): Round {
  return {
    id: 'round-1',
    joinCode: '1234',
    venue: 'cync',
    dayPass: false,
    course: { holes: pars.map((par, i) => ({ number: i + 1, par })) },
    balls: colours.slice(0, balls).map((c) => ({ id: c.toLowerCase(), colorName: c })),
  };
}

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
  });
});

describe('Home', () => {
  const { game } = finished([[3], [3]]);
  const returned = { ...game, ballsReturned: true };

  it('leads to the next round once another phone started it', () => {
    expect(homeTarget(game, 'round-2')).toBe('nextRound');
  });

  it('leads to Return balls while the balls are out, Join once they are in', () => {
    expect(homeTarget(game, null)).toBe('returnBalls');
    expect(homeTarget(returned, null)).toBe('join');
  });
});
