import { sheetPartsLayout } from './sheet-layout';

export function scrollEdges(y: number, most: number): { top: number; bottom: number } {
  'worklet';
  // Layout rounds to pixels, so a list that just fits can be a hair taller than its box.
  if (most <= 1) return { top: 0, bottom: 0 };
  const share = (hidden: number) => Math.min(1, Math.max(0, hidden / sheetPartsLayout.scrollFade));
  return { top: share(y), bottom: share(most - y) };
}
