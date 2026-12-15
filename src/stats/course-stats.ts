import type { CourseId } from '@/domain';

import { inPeriod } from './period';
import type { FinishedRound, Period } from './types';

const BEST_SHOWN = 5;

export interface RailPlayer {
  kind: 'player';
  key: string;
  /** Tied players share a place (1, 1, 3). */
  place: number;
  /** Same place as the row right above: the place shows once. */
  tied: boolean;
  crown: boolean;
  name: string;
  /** This phone's ball, in your group. */
  you: boolean;
  /** The ball's colour name. */
  color: string;
  vsPar: number;
  /** In your group's round. */
  group: boolean;
  lineAbove: boolean;
  lineBelow: boolean;
}

/** Players between ranked rows, or after the last (`tail`). */
export interface RailMore {
  kind: 'more';
  key: string;
  count: number;
  tail: boolean;
}

export type RailItem = RailPlayer | RailMore;

export interface CourseStats {
  rounds: number;
  /** Over every player's round in the period, to one decimal; null when nobody played. */
  averageVsPar: number | null;
  holesInOne: number;
  rail: RailItem[];
}

interface CourseStatsOptions {
  now: number;
  /** Your group's finished round, shown at its places when it is in the period. */
  yourGroup?: string;
  /** Only this course's rounds, where the venue has several. */
  course?: CourseId;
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

/** The finished rounds of `period` (on `course`): the three numbers and the rank rail. */
export function courseStats(
  history: readonly FinishedRound[],
  period: Period,
  { now, yourGroup, course }: CourseStatsOptions,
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
    rail: railOf(ranked(rounds, yourGroup)),
  };
}

/** Same score: your group above the others, then by player order. */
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

/** The best five others, your group at its places, dashed stretches for everyone between. */
function railOf(entries: readonly Entry[]): RailItem[] {
  const shown = new Set<number>();
  let best = 0;
  entries.forEach((e, i) => {
    if (e.group) shown.add(i);
    else if (best < BEST_SHOWN) {
      shown.add(i);
      best++;
    }
  });

  const rail: RailItem[] = [];
  let next = 0;
  const more = (upTo: number, tail: boolean) => {
    if (upTo > next) rail.push({ kind: 'more', key: `more-${next}`, count: upTo - next, tail });
  };
  [...shown]
    .sort((a, b) => a - b)
    .forEach((i) => {
      more(i, false);
      const e = entries[i];
      const above = rail.at(-1);
      const tied = above?.kind === 'player' && above.place === e.place;
      rail.push({
        kind: 'player',
        key: e.key,
        place: e.place,
        tied,
        crown: e.place === 1 && !tied,
        name: e.name,
        you: e.you,
        color: e.color,
        vsPar: e.vsPar,
        group: e.group,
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
