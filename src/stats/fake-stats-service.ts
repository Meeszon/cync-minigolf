// OPEN: Stats data

import { isOffline, unanswered, type FakeNetwork } from '@/backend/fake-network';
import { ballColors } from '@/domain';
import { createRandom, type Random } from '@/round/simulator/random';

import { daysBefore, HISTORY_DAYS } from './period';
import type { CourseId } from '@/domain';

import type { FinishedPlayer, FinishedRound, StatsService } from './types';

const NAMES = (
  'Olivia Jake Emma Noah Ava Mason Harper Lucas Ella Owen Grace Henry Lily Jack Mia Leo Sophia ' +
  'Ruby Liam Chloe Ethan Zoe Daan Sanne Lotte Finn Noor Milan Isa Sem Priya Mateo Yara Omar Hana ' +
  'Kai Nina Luca Elif Ben'
).split(' ');

type Range = readonly [number, number];

interface HistoryShape {
  names: readonly string[];
  roundsWeekday: Range;
  roundsWeekend: Range;
  players: readonly Range[];
  open: Range;
  vsPar: { mean: number; spread: number; best: number; worst: number };
  harderPerCourse: number;
  holesInOne: readonly Range[];
}

const DEMO: HistoryShape = {
  names: NAMES,
  roundsWeekday: [7, 14],
  roundsWeekend: [14, 22],
  players: [
    [2, 3],
    [3, 4],
    [4, 4],
    [5, 2],
    [6, 1],
  ],
  open: [11, 22.5],
  vsPar: { mean: 5.5, spread: 4, best: -9, worst: 28 },
  harderPerCourse: 3,
  holesInOne: [
    [0, 85],
    [1, 13],
    [2, 2],
  ],
};

const HOUR_MS = 60 * 60 * 1000;

export type VenueHistory = (
  venueId: string,
  courses: readonly CourseId[],
  now: number,
) => FinishedRound[];

interface FakeStatsSetup {
  courses: (venueId: string) => readonly CourseId[];
  history?: (...of: Parameters<VenueHistory>) => FinishedRound[] | Promise<FinishedRound[]>;
  network?: FakeNetwork;
}

export function createFakeStatsService({
  courses,
  history = demoHistory,
  network,
}: FakeStatsSetup): StatsService {
  return {
    venueHistory: async (venueId, now) =>
      isOffline(network) ? unanswered() : history(venueId, courses(venueId), now),
  };
}

export const generatedHistory =
  (shape: HistoryShape): VenueHistory =>
  (venueId, courses, now) => {
    const rounds: FinishedRound[] = [];
    for (let back = HISTORY_DAYS - 1; back >= 0; back--) {
      const day = daysBefore(now, back);
      const ofDay = courses.length
        ? courses.flatMap((course, i) =>
            dayOfRounds(shape, venueId, day, { id: course, i, of: courses }),
          )
        : dayOfRounds(shape, venueId, day);
      rounds.push(...ofDay.filter((r) => r.endedAt <= now).sort((a, b) => a.endedAt - b.endedAt));
    }
    return rounds;
  };

export const demoHistory = generatedHistory(DEMO);

function dayOfRounds(
  shape: HistoryShape,
  venueId: string,
  day: number,
  course?: { id: CourseId; i: number; of: readonly CourseId[] },
): FinishedRound[] {
  const date = new Date(day);
  const venue = course ? `${venueId}/${course.id}` : venueId;
  const key = `${venue}:${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const random = createRandom(fnv1a(key));
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  const [few, many] = weekend ? shape.roundsWeekend : shape.roundsWeekday;
  const n = course?.of.length ?? 1;
  const share = course ? (2 * (n - course.i)) / (n * (n + 1)) : 1;
  const [opens, closes] = shape.open;
  const ends = Array.from({ length: Math.max(1, Math.round(random.int(few, many) * share)) }, () =>
    Math.round(day + random.between(opens, closes) * HOUR_MS),
  ).sort((a, b) => a - b);
  const harder = (course?.i ?? 0) * shape.harderPerCourse;
  return ends.map((endedAt, i) => ({
    id: `${key}#${i}`,
    endedAt,
    ...(course && { courseId: course.id }),
    players: group(shape, random, harder),
  }));
}

function group(shape: HistoryShape, random: Random, harder: number): FinishedPlayer[] {
  const size = random.weighted(shape.players);
  const colors = random.shuffle(ballColors).slice(0, size);
  const names = random.shuffle(shape.names).slice(0, size);
  return colors.map((color, i) => ({
    name: names[i],
    color: color.name,
    vsPar: vsParOf(shape, random, harder),
    holesInOne: random.weighted(shape.holesInOne),
  }));
}

function vsParOf(shape: HistoryShape, random: Random, harder: number): number {
  const { spread, best, worst } = shape.vsPar;
  const mean = shape.vsPar.mean + harder;
  const boxMuller =
    Math.sqrt(-2 * Math.log(1 - random.next())) * Math.cos(2 * Math.PI * random.next());
  return Math.min(worst, Math.max(best, Math.round(mean + spread * boxMuller)));
}

function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
