import { LOCALE } from '@/format/locale';

export const NAME_MAX_LENGTH = 12;

export function cleanName(typed: string): string {
  return typed.trim().slice(0, NAME_MAX_LENGTH).trim();
}

export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0] ?? '';
  return first.toLocaleUpperCase(LOCALE.tag);
}
