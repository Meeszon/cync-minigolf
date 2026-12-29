import { LOCALE } from '@/format/locale';

const MAX_LENGTH = 12;
const MIN_LETTERS = 2;

const LETTER = /\p{L}/gu;
const LETTER_OR_DIGIT = /[\p{L}\p{Nd}]/u;
const ALLOWED = /\p{L}(?:(?![\uFE00-\uFE0F])[\p{Mn}\p{Mc}])*|[\p{Nd} .'‘’\-‐‑]/gu;
const WHOLE_NAME_IN_ONE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}가-힣]/u;

export type NameProblem = 'empty' | 'tooShort';

export function typedName(text: string): string {
  const characters = text.normalize('NFC').replace(/\s/g, ' ').match(ALLOWED) ?? [];
  let name = '';
  let length = 0;
  for (const character of characters) {
    length += Array.from(character).length;
    if (length > MAX_LENGTH) break;
    name += character;
  }
  return name;
}

export function cleanName(typed: string): string {
  return typedName(typed.trim()).trim();
}

export function nameProblem(typed: string): NameProblem | null {
  const name = cleanName(typed);
  if (name === '') return 'empty';
  const letters = name.match(LETTER)?.length ?? 0;
  return letters >= MIN_LETTERS || WHOLE_NAME_IN_ONE.test(name) ? null : 'tooShort';
}

export function initialOf(name: string): string {
  const first = name.match(LETTER_OR_DIGIT)?.[0] ?? Array.from(name.trim())[0] ?? '';
  return first.toLocaleUpperCase(LOCALE.tag);
}
