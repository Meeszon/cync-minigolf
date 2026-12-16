import { useState } from 'react';

// `value` must keep its identity between renders, or this sets state on every render.
export function useKept<T>(value: T, fresh: boolean): T {
  const [kept, setKept] = useState({ value });
  if (fresh && kept.value !== value) setKept({ value });
  return fresh ? value : kept.value;
}
