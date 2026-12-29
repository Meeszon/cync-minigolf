import { LOCALE } from './locale';

let clock: Intl.DateTimeFormat | null = null;
let day: Intl.DateTimeFormat | null = null;

export function formatDay(at: number): string {
  day ??= new Intl.DateTimeFormat(LOCALE.tag, { month: 'short', day: 'numeric' });
  return day.format(new Date(at));
}

export function formatClockTime(at: number): string {
  clock ??= new Intl.DateTimeFormat(LOCALE.tag, { hour: 'numeric', minute: '2-digit' });
  // ICU 72+ sets a narrow no-break space before AM/PM; the type keeps a plain one.
  return clock.format(new Date(at)).replace(/ /g, ' ');
}
