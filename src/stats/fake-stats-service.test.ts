import { ballColors } from '@/domain';

import { courseStats } from './course-stats';
import { daysBefore, startOfDay } from './period';
import { createFakeStatsService } from './fake-stats-service';

const EVENING = new Date(2026, 11, 14, 21, 0).getTime();
const colorNames = ballColors.map((c) => c.name);
const PAR_COURSES = ['fern', 'slate'];
const { venueHistory } = createFakeStatsService({
  courses: (venueId) => (venueId === 'par' ? PAR_COURSES : []),
});

describe('the fake venue history', () => {
  it('is the same for the same day, later in the day only adding rounds', async () => {
    const early = await venueHistory('cync', new Date(2026, 11, 14, 15, 0).getTime());
    const late = await venueHistory('cync', EVENING);
    expect(await venueHistory('cync', EVENING)).toEqual(late);
    expect(late.slice(0, early.length)).toEqual(early);
    expect(late.length).toBeGreaterThan(early.length);
  });

  it('differs per venue', async () => {
    expect(await venueHistory('par', EVENING)).not.toEqual(await venueHistory('cync', EVENING));
  });

  it('gives each course of a venue with several its own rounds, the later one harder', async () => {
    const history = await venueHistory('par', EVENING);
    const month = (course: string) =>
      courseStats(history, 'month', { now: EVENING, course }).averageVsPar ?? 0;
    expect(new Set(history.map((r) => r.courseId))).toEqual(new Set(PAR_COURSES));
    expect(month('slate')).toBeGreaterThan(month('fern'));
    expect((await venueHistory('cync', EVENING)).every((r) => r.courseId === undefined)).toBe(true);
  });

  it('holds the last 30 days, oldest first, nothing after now', async () => {
    const rounds = await venueHistory('cync', EVENING);
    const ends = rounds.map((r) => r.endedAt);
    expect(ends).toEqual([...ends].sort((a, b) => a - b));
    expect(Math.min(...ends)).toBeGreaterThanOrEqual(daysBefore(EVENING, 29));
    expect(Math.max(...ends)).toBeLessThanOrEqual(EVENING);
    expect(rounds.filter((r) => r.endedAt >= startOfDay(EVENING)).length).toBeGreaterThan(0);
  });

  it('makes believable groups: 2–6 balls of different colours, scores within reason', async () => {
    for (const round of await venueHistory('cync', EVENING)) {
      expect(round.players.length).toBeGreaterThanOrEqual(2);
      expect(round.players.length).toBeLessThanOrEqual(6);
      const colors = round.players.map((p) => p.color);
      expect(new Set(colors).size).toBe(colors.length);
      for (const p of round.players) {
        expect(colorNames).toContain(p.color);
        expect(p.vsPar).toBeGreaterThanOrEqual(-9);
        expect(p.vsPar).toBeLessThanOrEqual(28);
        expect(p.name.length).toBeGreaterThan(0);
      }
    }
  });

  it('adds up to numbers like the board’s', async () => {
    const history = await venueHistory('cync', EVENING);
    const month = courseStats(history, 'month', { now: EVENING });
    const today = courseStats(history, 'today', { now: EVENING });
    expect(month.rounds).toBeGreaterThan(200);
    expect(month.rounds).toBeLessThan(600);
    expect(today.rounds).toBeGreaterThan(3);
    expect(month.averageVsPar).toBeGreaterThan(3);
    expect(month.averageVsPar).toBeLessThan(8);
    expect(month.holesInOne).toBeGreaterThan(0);
  });
});
