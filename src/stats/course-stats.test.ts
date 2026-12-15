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
    expect([today.rounds, today.averageVsPar, today.holesInOne]).toEqual([1, 3, 3]);

    const week = courseStats(history, 'week', { now: NOW });
    expect([week.rounds, week.averageVsPar]).toEqual([2, 1.7]);

    expect(courseStats(history, 'month', { now: NOW }).rounds).toBe(3);
  });

  it('has no average with nothing played, and never a signed zero', () => {
    const empty = courseStats([], 'today', { now: NOW });
    expect([empty.rounds, empty.averageVsPar, empty.holesInOne, empty.rail]).toEqual([
      0,
      null,
      0,
      [],
    ]);
    const nearlyEven = round([-1, ...Array<number>(20).fill(0)]);
    expect(Object.is(courseStats([nearlyEven], 'today', { now: NOW }).averageVsPar, 0)).toBe(true);
  });

  it('averages large and negative scores to one decimal', () => {
    expect(courseStats([round([-3, -3, -4])], 'today', { now: NOW }).averageVsPar).toBe(-3.3);
    expect(courseStats([round([24, 25, 25, 25, 25])], 'today', { now: NOW }).averageVsPar).toBe(
      24.8,
    );
  });
});

describe('courseStats › courses', () => {
  const on = (courseId: string, scores: number[]) => ({ ...round(scores), courseId });

  it('counts only the picked course’s rounds, numbers and rail alike', () => {
    const history = [on('fern', [1, 3]), on('slate', [10]), on('fern', [-2])];
    const fern = courseStats(history, 'today', { now: NOW, course: 'fern' });
    expect([fern.rounds, fern.averageVsPar]).toEqual([2, 0.7]);
    expect(players(fern.rail).map((p) => p.vsPar)).toEqual([-2, 1, 3]);
    const slate = courseStats(history, 'today', { now: NOW, course: 'slate' });
    expect([slate.rounds, slate.averageVsPar]).toEqual([1, 10]);
    expect(courseStats(history, 'today', { now: NOW }).rounds).toBe(3);
  });

  it('shows your group only on the course its round ended on', () => {
    const mine = on('slate', [4]);
    const history = [on('fern', [1]), mine];
    const fern = courseStats(history, 'today', { now: NOW, course: 'fern', yourGroup: mine.id });
    expect(players(fern.rail).some((p) => p.group)).toBe(false);
    const slate = courseStats(history, 'today', { now: NOW, course: 'slate', yourGroup: mine.id });
    expect(players(slate.rail)[0].group).toBe(true);
  });
});

describe('courseStats › the rank rail', () => {
  it('shows the best five, then a tail stretch for the rest', () => {
    const { rail } = courseStats([round([3, -2, 5, 0, 8, 1, 9, 4])], 'today', { now: NOW });
    expect(shape(rail)).toEqual(['1', '2', '3', '4', '5', '+3 tail']);
    expect(players(rail).map((p) => p.vsPar)).toEqual([-2, 0, 1, 3, 4]);
  });

  it('shares a place between ties, a crown for everyone placed 1st', () => {
    const { rail } = courseStats([round([-1, -1, 2, 2, 4, 2])], 'today', { now: NOW });
    const rows = players(rail);
    expect(rows.map((p) => p.place)).toEqual([1, 1, 3, 3, 3]);
    expect(rows.map((p) => p.tied)).toEqual([true, true, true, true, true]);
    expect(rows.map((p) => p.crown)).toEqual([true, true, false, false, false]);
    const alone = players(courseStats([round([0, 1])], 'today', { now: NOW }).rail);
    expect(alone.map((p) => p.tied)).toEqual([false, false]);
  });

  it('opens a stretch ten players at a time, your group staying at its places', () => {
    const venue = round(
      Array.from({ length: 30 }, (_, i) => i),
      NOW - 2 * HOUR,
    );
    const mine = round([12.5], NOW - HOUR);
    const at = (opened: number[]) =>
      courseStats([venue, mine], 'today', { now: NOW, yourGroup: mine.id, opened }).rail;
    const closed = at([]);
    expect(shape(closed)).toEqual(['1', '2', '3', '4', '5', '+8', '14', '+17 tail']);
    const gap = closed[5];
    expect(gap.kind === 'more' && gap.from).toBe(5);
    expect(shape(at([5]))).toEqual([
      ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'],
      '+16 tail',
    ]);
    expect(shape(at([5, 15])).slice(-2)).toEqual(['25', '+6 tail']);
    const fresh = players(at([5, 15])).filter((p) => p.fresh);
    expect(fresh.map((p) => p.place)).toEqual([16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
    expect(players(closed).some((p) => p.fresh)).toBe(false);
    expect(shape(at([5, 15, 25])).at(-1)).toBe('31');
  });

  it('puts your group at its places after a dashed stretch, marking this phone’s ball', () => {
    const venue = round([0, 1, 2, 3, 4, 5, 6, 7], NOW - 2 * HOUR);
    const mine = round([6, 9], NOW - HOUR, [{ name: 'Mees', you: true }, { name: 'Sam' }]);
    const { rail } = courseStats([venue, mine], 'today', { now: NOW, yourGroup: mine.id });
    expect(shape(rail)).toEqual(['1', '2', '3', '4', '5', '+1', '7', '+2', '10']);
    const group = players(rail).filter((p) => p.group);
    expect(group.map((p) => [p.name, p.you])).toEqual([
      ['Mees', true],
      ['Sam', false],
    ]);
    expect(group.map((p) => p.place)).toEqual([7, 10]);
  });

  it('puts your group above others on the same score', () => {
    const venue = round([-3, 2, 2], NOW - 2 * HOUR);
    const mine = round([2], NOW - HOUR, [{ name: 'Mees', you: true }]);
    const { rail } = courseStats([venue, mine], 'today', { now: NOW, yourGroup: mine.id });
    const rows = players(rail);
    expect(rows.map((p) => [p.name, p.place, p.tied])).toEqual([
      [`${venue.id}p0`, 1, false],
      ['Mees', 2, true],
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
