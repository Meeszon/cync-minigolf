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
  /** The course menu, for VoiceOver. */
  coursePicker: 'Courses',
  courseLine: (holes: number, par: number) =>
    `${formatNumber(holes)} holes · par ${formatNumber(par)}`,
  courseSaid: (name: string, holes: number, par: number) =>
    `${name}, ${formatNumber(holes)} holes, par ${formatNumber(par)}`,
  /** The title that opens the course picker. */
  changeCourse: (course: string) => `Course: ${course}. Change course`,
  /** The header's left button, which opens it too. */
  changeCourseShort: 'Change course',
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
    row: (row: { place: string; tied: boolean; name: string; vsPar: number; group: boolean }) =>
      [
        `Place ${row.place}`,
        ...(row.tied ? ['tied'] : []),
        row.name,
        parSaid(row.vsPar),
        ...(row.group ? ['your group'] : []),
      ].join(', '),
    more: (n: number) => plural(n, { one: '# more player', other: '# more players' }),
    /** What opening a stretch does. */
    showMore: (n: number) => `Shows the next ${formatNumber(n)}`,
  },
  you: '(you)',
  leaderboard: 'Leaderboard',
};

function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
