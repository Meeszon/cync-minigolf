import { englishRules, pluralsOf } from '@/copy/plural';
import { formatNumber, formatSignedDecimal } from '@/format';
import type { Period } from '@/stats/types';

const { plural } = pluralsOf(englishRules);

const parSaid = (vsPar: number): string => {
  if (vsPar === 0) return 'even par';
  const strokes = Math.abs(vsPar);
  const n = Number.isInteger(strokes)
    ? formatNumber(strokes)
    : formatSignedDecimal(strokes).slice(1);
  return `${n} ${strokes === 1 ? 'stroke' : 'strokes'} ${vsPar < 0 ? 'under' : 'over'} par`;
};

export const statsCopy = {
  title: 'Course stats',
  periods: { today: 'Today', week: 'Week', month: 'Month' } satisfies Record<Period, string>,
  periodSwitch: 'Period',
  courseSwitch: 'Course',
  empty: {
    today: 'No rounds finished yet today.',
    week: 'No rounds finished this week.',
    month: 'No rounds finished this month.',
  } satisfies Record<Period, string>,
  /** Under each number; the word follows the count. */
  labels: {
    rounds: (n: number) => (n === 1 ? 'round' : 'rounds'),
    average: 'avg vs par',
    holesInOne: (n: number) => (n === 1 ? 'ace' : 'aces'),
  },
  /** Shown for the average when nobody played. */
  noAverage: '–',
  said: {
    rounds: (n: number) => plural(n, { one: '# round', other: '# rounds' }),
    average: (vsPar: number | null) =>
      vsPar === null ? 'No average score yet' : `${capitalised(parSaid(vsPar))} on average`,
    holesInOne: (n: number) => plural(n, { one: '# ace', other: '# aces' }),
    row: (place: string, name: string, vsPar: number, group: boolean) =>
      [`Place ${place}`, name, parSaid(vsPar), ...(group ? ['your group'] : [])].join(', '),
    more: (n: number) => plural(n, { one: '# more player', other: '# more players' }),
  },
  you: '(you)',
  leaderboard: 'Leaderboard',
};

function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
