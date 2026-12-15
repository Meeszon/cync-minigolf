// The venue's history until the backend exists. OPEN: Stats data

import { ballColors } from '@/domain';
import { createRandom, type Random } from '@/round/simulator/random';

import { daysBefore, HISTORY_DAYS } from './period';
import type { FinishedPlayer, FinishedRound, StatsService } from './types';

const NAMES = (
  'Olivia Jake Emma Noah Ava Mason Harper Lucas Ella Owen Grace Henry Lily Jack Mia Leo Sophia ' +
  'Ruby Liam Chloe Ethan Zoe Daan Sanne Lotte Finn Noor Milan Isa Sem Priya Mateo Yara Omar Hana ' +
  'Kai Nina Luca Elif Ben'
).split(' ');

const HISTORY = {
  roundsWeekday: [7, 14],
  roundsWeekend: [14, 22],
  players: [
    [2, 3],
    [3, 4],
    [4, 4],
    [5, 2],
    [6, 1],
  ],
  /** Local hours rounds end between. */
  open: [11, 22.5],
  vsPar: { mean: 5.5, spread: 4, best: -9, worst: 28 },
  holesInOne: [
    [0, 85],
    [1, 13],
    [2, 2],
  ],
} as const;

const HOUR_MS = 60 * 60 * 1000;

export function createFakeStatsService(): StatsService {
  return {
    venueHistory: (venueId, now) => Promise.resolve(venueHistory(venueId, now)),
  };
}

/** The same for the same day. */
function venueHistory(venueId: string, now: number): FinishedRound[] {
  const rounds: FinishedRound[] = [];
  for (let back = HISTORY_DAYS - 1; back >= 0; back--) {
    const day = daysBefore(now, back);
    rounds.push(...dayOfRounds(venueId, day).filter((r) => r.endedAt <= now));
  }
  return rounds;
}

function dayOfRounds(venueId: string, day: number): FinishedRound[] {
  const date = new Date(day);
  const key = `${venueId}:${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const random = createRandom(hash(key));
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  const [few, many] = weekend ? HISTORY.roundsWeekend : HISTORY.roundsWeekday;
  const [opens, closes] = HISTORY.open;
  const ends = Array.from({ length: random.int(few, many) }, () =>
    Math.round(day + random.between(opens, closes) * HOUR_MS),
  ).sort((a, b) => a - b);
  return ends.map((endedAt, i) => ({
    id: `${key}#${i}`,
    endedAt,
    players: group(random),
  }));
}

function group(random: Random): FinishedPlayer[] {
  const size = random.weighted(HISTORY.players);
  const colors = random.shuffle(ballColors).slice(0, size);
  const names = random.shuffle(NAMES).slice(0, size);
  return colors.map((color, i) => ({
    name: names[i],
    color: color.name,
    vsPar: vsParOf(random),
    holesInOne: random.weighted(HISTORY.holesInOne),
  }));
}

function vsParOf(random: Random): number {
  const { mean, spread, best, worst } = HISTORY.vsPar;
  // Box-Muller: a bell curve from two uniform draws.
  const normal =
    Math.sqrt(-2 * Math.log(1 - random.next())) * Math.cos(2 * Math.PI * random.next());
  return Math.min(worst, Math.max(best, Math.round(mean + spread * normal)));
}

/** FNV-1a. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
