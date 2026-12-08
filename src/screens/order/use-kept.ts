import { useState } from 'react';

/** The value as it was when `fresh` was last true. It must keep its identity between renders. */
export function useKept<T>(value: T, fresh: boolean): T {
  const [kept, setKept] = useState({ value });
  if (fresh && kept.value !== value) setKept({ value });
  return fresh ? value : kept.value;
}
