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

  it('makes groups of 2–6 balls, each of a different known colour', async () => {
    const rounds = await venueHistory('cync', EVENING);
    const sizes = rounds.map((r) => r.players.length);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(6);
    const sound = rounds.every((r) => {
      const colors = r.players.map((p) => p.color);
      return new Set(colors).size === colors.length && colors.every((c) => colorNames.includes(c));
    });
    expect(sound).toBe(true);
  });
});
