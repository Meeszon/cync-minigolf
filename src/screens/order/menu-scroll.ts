export function tabsAt(scrollY: number, restTop: number, stuck: number): number {
  'worklet';
  return restTop + Math.max(0, scrollY - (restTop - stuck));
}

export function fadeStrength(scrollY: number, grows: number): number {
  'worklet';
  const t = Math.min(1, Math.max(0, scrollY / grows));
  return t * t * (3 - 2 * t);
}

export function backToTabs(scrollY: number, travel: number): number {
  'worklet';
  return Math.max(0, scrollY - travel);
}
