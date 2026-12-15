import { LOCALE } from './locale';

let clock: Intl.DateTimeFormat | null = null;

/** The phone's local time of day: "7:54 PM". */
export function formatClockTime(at: number): string {
  clock ??= new Intl.DateTimeFormat(LOCALE.tag, { hour: 'numeric', minute: '2-digit' });
  // ICU 72+ sets a narrow no-break space before AM/PM; the type keeps a plain one.
  return clock.format(new Date(at)).replace(/ /g, ' ');
}
