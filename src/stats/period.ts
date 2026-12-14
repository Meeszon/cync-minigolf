import type { Period } from './types';

const PERIOD_DAYS: Readonly<Record<Period, number>> = { today: 1, week: 7, month: 30 };

export const HISTORY_DAYS = PERIOD_DAYS.month;

/** Local midnight of the day `now` is in. */
export function startOfDay(now: number): number {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

/** Local midnight `days` days before the day `now` is in. */
export function daysBefore(now: number, days: number): number {
  const day = new Date(startOfDay(now));
  day.setDate(day.getDate() - days);
  return day.getTime();
}

/** Today, or the last 7 or 30 days counting today. */
export function periodStart(period: Period, now: number): number {
  return daysBefore(now, PERIOD_DAYS[period] - 1);
}

export function inPeriod(endedAt: number, period: Period, now: number): boolean {
  return endedAt >= periodStart(period, now) && endedAt <= now;
}

export function isOlderThanHistory(endedAt: number, now: number): boolean {
  return endedAt < daysBefore(now, HISTORY_DAYS);
}
