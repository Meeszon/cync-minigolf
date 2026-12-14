// What Course stats shows, picked and worded from the finished rounds.

import { initialOf } from '@/components/ball/initial';
import type { Segment } from '@/components/segmented-tabs';
import { colorsOf } from '@/domain';
import { courseStats, type RailItem } from '@/stats/course-stats';
import { formatAverage, formatCount, formatVsPar } from '@/stats/format';
import { lastRound } from '@/stats/phone-rounds';
import type { FinishedRound, Period, PhoneRound } from '@/stats/types';
import { venueHistory } from '@/stats/venue-history';

export const PERIODS: readonly Segment<Period>[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
];

const EMPTY: Readonly<Record<Period, string>> = {
  today: 'No rounds finished yet today.',
  week: 'No rounds finished this week.',
  month: 'No rounds finished this month.',
};

export interface StatsHistory {
  rounds: FinishedRound[];
  /** This phone's last finished round at this venue. */
  yourGroup?: string;
}

/** The venue's generated history with this phone's own rounds at this venue. */
export function statsHistory(
  venueId: string,
  now: number,
  phoneRounds: readonly PhoneRound[],
): StatsHistory {
  const mine = phoneRounds.filter((r) => r.venueId === venueId && r.endedAt <= now);
  return { rounds: [...venueHistory(venueId, now), ...mine], yourGroup: lastRound(mine)?.id };
}

export interface StatCell {
  key: 'rounds' | 'average' | 'holesInOne';
  value: number;
  format: (value: number) => string;
  label: string;
  large: boolean;
  accessibilityLabel: string;
}

export type PlaceMark =
  | { kind: 'number'; text: string }
  /** Tied with the row above. */
  | { kind: 'dot' }
  /** Your group's place, in their colour. */
  | { kind: 'pill'; text: string }
  /** Your group, tied with the row above. */
  | { kind: 'node' };

export interface RailRowView {
  kind: 'player';
  key: string;
  mark: PlaceMark;
  /** The ball's light colour. */
  fill: string;
  initial: string;
  name: string;
  score: string;
  crown: boolean;
  lineAbove: boolean;
  lineBelow: boolean;
  accessibilityLabel: string;
}

export interface RailMoreView {
  kind: 'more';
  key: string;
  text: string;
  tail: boolean;
  accessibilityLabel: string;
}

export type RailView = RailRowView | RailMoreView;

export interface StatsView {
  cells: StatCell[];
  rail: RailView[];
  /** When nobody finished a round in the period. */
  empty: string | null;
}

export function statsView(history: StatsHistory, period: Period, now: number): StatsView {
  const stats = courseStats(history.rounds, period, { now, yourGroup: history.yourGroup });
  const roundCount = stats.rounds.value;
  return {
    cells: [
      {
        key: 'rounds',
        value: roundCount,
        format: formatCount,
        label: 'rounds',
        large: false,
        accessibilityLabel: `${stats.rounds.text} ${roundCount === 1 ? 'round' : 'rounds'}`,
      },
      {
        key: 'average',
        value: stats.averageVsPar.value,
        format: formatAverage,
        label: 'avg vs par',
        large: true,
        accessibilityLabel: `Average ${parSaid(stats.averageVsPar.value)}`,
      },
      {
        key: 'holesInOne',
        value: stats.holesInOne.value,
        format: formatCount,
        label: 'aces',
        large: false,
        accessibilityLabel: `${stats.holesInOne.text} ${stats.holesInOne.value === 1 ? 'ace' : 'aces'}`,
      },
    ],
    rail: stats.rail.map(railItemView),
    empty: stats.rail.length === 0 ? EMPTY[period] : null,
  };
}

function railItemView(item: RailItem): RailView {
  if (item.kind === 'more') {
    const count = formatCount(item.count);
    return {
      kind: 'more',
      key: item.key,
      text: `+${count}`,
      tail: item.tail,
      accessibilityLabel: `${count} more ${item.count === 1 ? 'player' : 'players'}`,
    };
  }
  const place = formatCount(item.place);
  const mark: PlaceMark = item.group
    ? item.tied
      ? { kind: 'node' }
      : { kind: 'pill', text: place }
    : item.tied
      ? { kind: 'dot' }
      : { kind: 'number', text: place };
  return {
    kind: 'player',
    key: item.key,
    mark,
    fill: colorsOf(item.color).fill,
    initial: initialOf(item.name),
    name: item.name,
    score: formatVsPar(item.vsPar),
    crown: item.crown,
    lineAbove: item.lineAbove,
    lineBelow: item.lineBelow,
    accessibilityLabel: [
      `Place ${place}`,
      item.name,
      parSaid(item.vsPar),
      ...(item.group ? ['your group'] : []),
    ].join(', '),
  };
}

function parSaid(vsPar: number): string {
  const rounded = Math.round(vsPar * 10) / 10;
  if (rounded === 0) return 'even par';
  return `${Math.abs(rounded)} ${rounded < 0 ? 'under' : 'over'} par`;
}
