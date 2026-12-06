/**
 * A player's initial, as their ball dot and the ball on the In round dial show it: the first
 * letter of their name (or of the ball's colour), upper case.
 */
export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0] ?? '';
  return first.toLocaleUpperCase('en-US');
}
