import { LOCALE } from '@/format/locale';

import { en, type Copy } from './en';

const catalogues = { en } satisfies Record<string, Copy>;

export function t(): Copy {
  return catalogues[LOCALE.language];
}

export function useCopy(): Copy {
  return t();
}

export type { Copy };
