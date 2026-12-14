import { courseStats, type RailItem, type RailPlayer } from './course-stats';
import type { FinishedPlayer, FinishedRound } from './types';

const NOW = new Date(2026, 11, 14, 20, 0).getTime();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

let n = 0;
function round(scores: readonly number[], at = NOW - HOUR, extra: Partial<FinishedPlayer>[] = []) {
  const id = `r${n++}`;
  return {
    id,
    endedAt: at,
    players: scores.map((vsPar, i) => ({
      name: `${id}p${i}`,
      color: 'Blue',
      vsPar,
      holesInOne: 0,
      ...extra[i],
    })),
  } satisfies FinishedRound;
}

const players = (rail: RailItem[]) => rail.filter((r): r is RailPlayer => r.kind === 'player');
const shape = (rail: RailItem[]) =>
  rail.map((r) => (r.kind === 'more' ? `+${r.count}${r.tail ? ' tail' : ''}` : `${r.place}`));

describe('courseStats › the three numbers', () => {
  it('counts rounds and holes in one and averages vs par over players, in the period', () => {
    const history = [
      round([2, 4], NOW - HOUR, [{ holesInOne: 1 }, { holesInOne: 2 }]),
      round([-1], NOW - 3 * DAY, [{ holesInOne: 1 }]),
      round([10], NOW - 20 * DAY),
      round([0], NOW + HOUR),
    ];
    const today = courseStats(history, 'today', { now: NOW });
    expect(today.rounds).toEqual({ value: 1, text: '1' });
    expect(today.averageVsPar).toEqual({ value: 3, text: '+3.0' });
    expect(today.holesInOne).toEqual({ value: 3, text: '3' });

    const week = courseStats(history, 'week', { now: NOW });
    expect(week.rounds.value).toBe(2);
    expect(week.averageVsPar.text).toBe('+1.7');

    expect(courseStats(history, 'month', { now: NOW }).rounds.value).toBe(3);
  });

  it('is all zero with nothing played', () => {
    const empty = courseStats([], 'today', { now: NOW });
    expect([empty.rounds.text, empty.averageVsPar.text, empty.holesInOne.text]).toEqual([
      '0',
      '0.0',
      '0',
    ]);
    expect(empty.rail).toEqual([]);
  });
});

describe('courseStats › the rank rail', () => {
  it('shows the best five, then a tail stretch for the rest', () => {
    const { rail } = courseStats([round([3, -2, 5, 0, 8, 1, 9, 4])], 'today', { now: NOW });
    expect(shape(rail)).toEqual(['1', '2', '3', '4', '5', '+3 tail']);
    expect(players(rail).map((p) => p.vsPar)).toEqual([-2, 0, 1, 3, 4]);
  });

  it('shares a place between ties and shows it once; the crown only on the first', () => {
    const { rail } = courseStats([round([-1, -1, 2, 2, 2, 5])], 'today', { now: NOW });
    const rows = players(rail);
    expect(rows.map((p) => p.place)).toEqual([1, 1, 3, 3, 3]);
    expect(rows.map((p) => p.tied)).toEqual([false, true, false, true, true]);
    expect(rows.map((p) => p.crown)).toEqual([true, false, false, false, false]);
  });

  it('puts your group at its places after a dashed stretch, with (you) on this phone’s ball', () => {
    const venue = round([0, 1, 2, 3, 4, 5, 6, 7], NOW - 2 * HOUR);
    const mine = round([6, 9], NOW - HOUR, [{ name: 'Mees', you: true }, { name: 'Sam' }]);
    const { rail } = courseStats([venue, mine], 'today', { now: NOW, yourGroup: mine.id });
    expect(shape(rail)).toEqual(['1', '2', '3', '4', '5', '+1', '7', '+2', '10']);
    const group = players(rail).filter((p) => p.group);
    expect(group.map((p) => p.name)).toEqual(['Mees (you)', 'Sam']);
    expect(group.map((p) => p.place)).toEqual([7, 10]);
  });

  it('puts your group above others on the same score', () => {
    const venue = round([-3, 2, 2], NOW - 2 * HOUR);
    const mine = round([2], NOW - HOUR, [{ name: 'Mees', you: true }]);
    const { rail } = courseStats([venue, mine], 'today', { now: NOW, yourGroup: mine.id });
    const rows = players(rail);
    expect(rows.map((p) => [p.name, p.place, p.tied])).toEqual([
      [`${venue.id}p0`, 1, false],
      ['Mees (you)', 2, false],
      [`${venue.id}p1`, 2, true],
      [`${venue.id}p2`, 2, true],
    ]);
  });

  it('keeps the best five others when your group is among them', () => {
    const venue = round([1, 2, 3, 4, 5, 6, 7], NOW - 2 * HOUR);
    const mine = round([0], NOW - HOUR);
    const { rail } = courseStats([venue, mine], 'today', { now: NOW, yourGroup: mine.id });
    expect(shape(rail)).toEqual(['1', '2', '3', '4', '5', '6', '+2 tail']);
    expect(players(rail)[0].group).toBe(true);
  });

  it('leaves out your group when its round is not in the period', () => {
    const mine = round([-5], NOW - 3 * DAY);
    const today = courseStats([round([1, 2]), mine], 'today', { now: NOW, yourGroup: mine.id });
    expect(players(today.rail).some((p) => p.group)).toBe(false);
    const week = courseStats([round([1, 2]), mine], 'week', { now: NOW, yourGroup: mine.id });
    expect(players(week.rail)[0].group).toBe(true);
  });

  it('draws the rail line between rows: none above the first, none below a last row', () => {
    const { rail } = courseStats([round([1, 2, 3])], 'today', { now: NOW });
    expect(players(rail).map((p) => [p.lineAbove, p.lineBelow])).toEqual([
      [false, true],
      [true, true],
      [true, false],
    ]);
    const long = courseStats([round([1, 2, 3, 4, 5, 6])], 'today', { now: NOW }).rail;
    expect(players(long).at(-1)?.lineBelow).toBe(true);
  });
});
