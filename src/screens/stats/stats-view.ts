import type { Segment } from '@/components/segmented-tabs';
import { t, type Copy } from '@/copy';
import { colorsOf, initialOf, type CourseId } from '@/domain';
import { formatCount, formatNumber, formatSigned, formatSignedDecimal } from '@/format';
import { courseStats, MORE_STEP, type RailItem } from '@/stats/course-stats';
import { lastRound } from '@/stats/phone-rounds';
import type { FinishedRound, Period, PhoneRound } from '@/stats/types';

const PERIOD_ORDER: readonly Period[] = ['today', 'week', 'month'];

export const periodSegments = (copy: Copy): Segment<Period>[] =>
  PERIOD_ORDER.map((id) => ({ id, label: copy.stats.periods[id] }));

export interface StatsHistory {
  rounds: FinishedRound[];
  yourGroup?: string;
}

export function statsHistory(
  venueRounds: readonly FinishedRound[],
  venueId: string,
  now: number,
  phoneRounds: readonly PhoneRound[],
): StatsHistory {
  const mine = phoneRounds.filter((r) => r.venueId === venueId && r.endedAt <= now);
  return { rounds: [...venueRounds, ...mine], yourGroup: lastRound(mine)?.id };
}

// OPEN: Stats opening period
export function openingPeriod(history: StatsHistory, now: number, course?: CourseId): Period {
  return (
    PERIOD_ORDER.find(
      (period) => courseStats(history.rounds, period, { now, course }).rounds > 0,
    ) ?? 'today'
  );
}

export interface StatCell {
  key: 'rounds' | 'average' | 'holesInOne';
  value: number | null;
  format: (value: number) => string;
  label: string;
  large: boolean;
  accessibilityLabel: string;
}

export interface PlaceMark {
  kind: 'number' | 'pill';
  text: string;
}

export interface RailRowView {
  kind: 'player';
  key: string;
  mark: PlaceMark;
  fill: string;
  initial: string;
  name: string;
  you: string | null;
  score: string;
  crown: boolean;
  fresh: boolean;
  lineAbove: boolean;
  lineBelow: boolean;
  accessibilityLabel: string;
}

export interface RailMoreView {
  kind: 'more';
  key: string;
  from: number;
  text: string;
  tail: boolean;
  accessibilityLabel: string;
  accessibilityHint: string;
}

export type RailView = RailRowView | RailMoreView;

export interface StatsView {
  cells: StatCell[];
  rail: RailView[];
  empty: string | null;
}

export function statsView(
  history: StatsHistory,
  period: Period,
  now: number,
  course?: CourseId,
  opened: readonly number[] = [],
): StatsView {
  const stats = courseStats(history.rounds, period, {
    now,
    yourGroup: history.yourGroup,
    course,
    opened,
  });
  const { said, labels, empty } = t().stats;
  return {
    cells: [
      {
        key: 'rounds',
        value: stats.rounds,
        format: formatCount,
        label: labels.rounds(stats.rounds),
        large: false,
        accessibilityLabel: said.rounds(stats.rounds),
      },
      {
        key: 'average',
        value: stats.averageVsPar,
        format: formatSignedDecimal,
        label: labels.average,
        large: true,
        accessibilityLabel: said.average(stats.averageVsPar),
      },
      {
        key: 'holesInOne',
        value: stats.holesInOne,
        format: formatCount,
        label: labels.holesInOne(stats.holesInOne),
        large: false,
        accessibilityLabel: said.holesInOne(stats.holesInOne),
      },
    ],
    rail: stats.rail.map(railItemView),
    empty: stats.rail.length === 0 ? empty[period] : null,
  };
}

function railItemView(item: RailItem): RailView {
  const copy = t().stats;
  if (item.kind === 'more') {
    return {
      kind: 'more',
      key: item.key,
      from: item.from,
      text: `+${formatCount(item.count)}`,
      tail: item.tail,
      accessibilityLabel: copy.said.more(item.count),
      accessibilityHint: copy.said.showMore(Math.min(item.count, MORE_STEP)),
    };
  }
  const place = formatNumber(item.place);
  const mark: PlaceMark = { kind: item.group ? 'pill' : 'number', text: place };
  const you = item.you ? copy.you : null;
  return {
    kind: 'player',
    key: item.key,
    mark,
    fill: colorsOf(item.color).fill,
    initial: initialOf(item.name),
    name: item.name,
    you,
    score: formatSigned(item.vsPar),
    crown: item.crown,
    fresh: item.fresh,
    lineAbove: item.lineAbove,
    lineBelow: item.lineBelow,
    accessibilityLabel: copy.said.row({
      place,
      tied: item.tied,
      name: you ? `${item.name} ${you}` : item.name,
      vsPar: item.vsPar,
      group: item.group,
    }),
  };
}
