/**
 * Where the tabs stand in the scroll's content: at their rest place, which scrolls natively, until
 * they reach `stuck` on screen; from there they are held. A pull past the top takes them along.
 */
export function tabsAt(scrollY: number, restTop: number, stuck: number): number {
  'worklet';
  return restTop + Math.max(0, scrollY - (restTop - stuck));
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
