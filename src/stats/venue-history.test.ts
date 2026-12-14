import { ballColors } from '@/domain';

import { courseStats } from './course-stats';
import { daysBefore, startOfDay } from './period';
import { venueHistory } from './venue-history';

const EVENING = new Date(2026, 11, 14, 21, 0).getTime();
const colorNames = ballColors.map((c) => c.name);

describe('venueHistory', () => {
  it('is the same for the same day, later in the day only adding rounds', () => {
    const early = venueHistory('cync', new Date(2026, 11, 14, 15, 0).getTime());
    const late = venueHistory('cync', EVENING);
    expect(venueHistory('cync', EVENING)).toEqual(late);
    expect(late.slice(0, early.length)).toEqual(early);
    expect(late.length).toBeGreaterThan(early.length);
  });

  it('differs per venue', () => {
    expect(venueHistory('par', EVENING)).not.toEqual(venueHistory('cync', EVENING));
  });

  it('holds the last 30 days, oldest first, nothing after now', () => {
    const rounds = venueHistory('cync', EVENING);
    const ends = rounds.map((r) => r.endedAt);
    expect(ends).toEqual([...ends].sort((a, b) => a - b));
    expect(Math.min(...ends)).toBeGreaterThanOrEqual(daysBefore(EVENING, 29));
    expect(Math.max(...ends)).toBeLessThanOrEqual(EVENING);
    expect(rounds.filter((r) => r.endedAt >= startOfDay(EVENING)).length).toBeGreaterThan(0);
  });

  it('makes believable groups: 2–6 balls of different colours, scores within reason', () => {
    for (const round of venueHistory('cync', EVENING)) {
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

  it('adds up to numbers like the board’s', () => {
    const history = venueHistory('cync', EVENING);
    const month = courseStats(history, 'month', { now: EVENING });
    const today = courseStats(history, 'today', { now: EVENING });
    expect(month.rounds.value).toBeGreaterThan(200);
    expect(month.rounds.value).toBeLessThan(600);
    expect(today.rounds.value).toBeGreaterThan(3);
    expect(month.averageVsPar.value).toBeGreaterThan(3);
    expect(month.averageVsPar.value).toBeLessThan(8);
    expect(month.holesInOne.value).toBeGreaterThan(0);
  });
});
