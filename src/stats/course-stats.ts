import type { CourseId } from '@/domain';

import { inPeriod } from './period';
import type { FinishedRound, Period } from './types';

const BEST_SHOWN = 5;
export const MORE_STEP = 10;

export interface RailPlayer {
  kind: 'player';
  key: string;
  place: number;
  tied: boolean;
  crown: boolean;
  name: string;
  you: boolean;
  color: string;
  vsPar: number;
  group: boolean;
  fresh: boolean;
  lineAbove: boolean;
  lineBelow: boolean;
}

export interface RailMore {
  kind: 'more';
  key: string;
  from: number;
  count: number;
  tail: boolean;
}

export type RailItem = RailPlayer | RailMore;

export interface CourseStats {
  rounds: number;
  averageVsPar: number | null;
  holesInOne: number;
  rail: RailItem[];
}

interface CourseStatsOptions {
  now: number;
  yourGroup?: string;
  course?: CourseId;
  opened?: readonly number[];
}

interface Entry {
  key: string;
  name: string;
  you: boolean;
  color: string;
  vsPar: number;
  group: boolean;
  endedAt: number;
  seat: number;
  place: number;
}

export function courseStats(
  history: readonly FinishedRound[],
  period: Period,
  { now, yourGroup, course, opened = [] }: CourseStatsOptions,
): CourseStats {
  const rounds = history.filter(
    (r) => inPeriod(r.endedAt, period, now) && (course === undefined || r.courseId === course),
  );
  const players = rounds.flatMap((r) => r.players);
  const average = players.length
    ? Math.round((10 * players.reduce((sum, p) => sum + p.vsPar, 0)) / players.length) / 10
    : null;
  return {
    rounds: rounds.length,
    // Math.round gives −0 for a small negative mean.
    averageVsPar: average === 0 ? 0 : average,
    holesInOne: players.reduce((sum, p) => sum + p.holesInOne, 0),
    rail: railOf(ranked(rounds, yourGroup), opened),
  };
}

function ranked(rounds: readonly FinishedRound[], yourGroup: string | undefined): Entry[] {
  const entries = rounds.flatMap((round) =>
    round.players.map((p, seat) => {
      const group = round.id === yourGroup;
      return {
        key: `${round.id}/${seat}`,
        name: p.name,
        you: group && p.you === true,
        color: p.color,
        vsPar: p.vsPar,
        group,
        endedAt: round.endedAt,
        seat,
        place: 0,
      };
    }),
  );
  entries.sort(
    (a, b) =>
      a.vsPar - b.vsPar ||
      Number(b.group) - Number(a.group) ||
      a.endedAt - b.endedAt ||
      a.seat - b.seat,
  );
  entries.forEach((e, i) => {
    e.place = i > 0 && entries[i - 1].vsPar === e.vsPar ? entries[i - 1].place : i + 1;
  });
  return entries;
}

function railOf(entries: readonly Entry[], opened: readonly number[]): RailItem[] {
  const shown = new Set<number>();
  let best = 0;
  entries.forEach((e, i) => {
    if (e.group) shown.add(i);
    else if (best < BEST_SHOWN) {
      shown.add(i);
      best++;
    }
  });
  const fresh = new Set<number>();
  opened.forEach((from, n) => {
    for (let i = from; i < Math.min(from + MORE_STEP, entries.length); i++) {
      if (n === opened.length - 1 && !shown.has(i)) fresh.add(i);
      shown.add(i);
    }
  });
  const shares = new Map<number, number>();
  for (const e of entries) shares.set(e.place, (shares.get(e.place) ?? 0) + 1);

  const rail: RailItem[] = [];
  let next = 0;
  const more = (upTo: number, tail: boolean) => {
    if (upTo > next) {
      rail.push({ kind: 'more', key: `more-${next}`, from: next, count: upTo - next, tail });
    }
  };
  [...shown]
    .sort((a, b) => a - b)
    .forEach((i) => {
      more(i, false);
      const e = entries[i];
      rail.push({
        kind: 'player',
        key: e.key,
        place: e.place,
        tied: (shares.get(e.place) ?? 0) > 1,
        crown: e.place === 1,
        name: e.name,
        you: e.you,
        color: e.color,
        vsPar: e.vsPar,
        group: e.group,
        fresh: fresh.has(i),
        lineAbove: rail.length > 0,
        lineBelow: true,
      });
      next = i + 1;
    });
  more(entries.length, true);

  const last = rail.at(-1);
  if (last?.kind === 'player') last.lineBelow = false;
  return rail;
}
