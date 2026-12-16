import { formatNumber } from '@/format/numbers';

type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

export type Forms = Partial<Record<PluralCategory, string>> & { other: string };

// By hand: Hermes has no Intl.PluralRules.
export interface PluralRules {
  cardinal: (n: number) => PluralCategory;
  ordinal: (n: number) => PluralCategory;
}

const pick = (forms: Forms, category: PluralCategory, n: number): string =>
  (forms[category] ?? forms.other).replace('#', formatNumber(n));

export function pluralsOf(rules: PluralRules) {
  return {
    plural: (n: number, forms: Forms) => pick(forms, rules.cardinal(n), n),
    ordinal: (n: number, forms: Forms) => pick(forms, rules.ordinal(n), n),
  };
}

export const englishRules: PluralRules = {
  cardinal: (n) => (n === 1 ? 'one' : 'other'),
  ordinal: (n) => {
    const ten = n % 10;
    const hundred = n % 100;
    if (ten === 1 && hundred !== 11) return 'one';
    if (ten === 2 && hundred !== 12) return 'two';
    if (ten === 3 && hundred !== 13) return 'few';
    return 'other';
  },
};
