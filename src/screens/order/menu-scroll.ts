/** The tabs scroll up with the content until they reach `stuck`, then stay there. */
export function tabsTopAt(scrollY: number, restTop: number, stuck: number): number {
  'worklet';
  return Math.max(restTop - scrollY, stuck);
}

/** How much of the fade under the tabs shows: none at rest, so the first card is never dimmed. */
export function fadeStrength(scrollY: number, grows: number): number {
  'worklet';
  const t = Math.min(1, Math.max(0, scrollY / grows));
  return t * t * (3 - 2 * t);
}

/** How far a category switch scrolls back, to put the new list just under the stuck tabs. */
export function backToTabs(scrollY: number, travel: number): number {
  'worklet';
  return Math.max(0, scrollY - travel);
}
