interface RailFade {
  fadeOver: number;
  shrink: number;
  fade: number;
}

export function railFade(dx: number, rail: RailFade, still: boolean) {
  'worklet';
  const t = Math.min(1, Math.abs(dx) / rail.fadeOver);
  return { scale: still ? 1 : 1 - rail.shrink * t, opacity: 1 - rail.fade * t };
}

export function railNearest(
  offset: number,
  slot: number,
  count: number,
  was: number,
  slack: number,
) {
  'worklet';
  const i = Math.max(0, Math.min(count - 1, Math.round(offset / slot)));
  if (i === was || was < 0 || was >= count) return i;
  return Math.abs(offset - was * slot) > slot / 2 + slack ? i : was;
}

export function railRestingAt(offset: number, slot: number, count: number) {
  'worklet';
  const i = Math.round(offset / slot);
  if (Math.abs(offset - i * slot) > 0.5) return -1;
  return Math.max(0, Math.min(count - 1, i));
}
