export const NAME_MAX_LENGTH = 12;

/** A name as it is sent: trimmed, at most 12 characters. */
export function cleanName(typed: string): string {
  return typed.trim().slice(0, NAME_MAX_LENGTH).trim();
}
