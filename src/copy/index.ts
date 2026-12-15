import { LOCALE } from '@/format/locale';

import { en, type Copy } from './en';

/** A second language adds its file here, typed `Copy` so it has every key. */
const catalogues = { en } satisfies Record<string, Copy>;

/** The words in the app's language, for views and other code outside React. */
export function t(): Copy {
  return catalogues[LOCALE.language];
}

/** The words in the app's language, for components (a language switch would re-render here). */
export function useCopy(): Copy {
  return t();
}

export type { Copy };
