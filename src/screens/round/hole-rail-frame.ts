// The rail's per-frame math, run on the UI thread as it scrolls.

interface RailFade {
  fadeOver: number;
  shrink: number;
  fade: number;
}

/** A card's scale and opacity, `dx` from the rail's centre; `still` keeps it full size. */
export function railFade(dx: number, rail: RailFade, still: boolean) {
  'worklet';
  const t = Math.min(1, Math.abs(dx) / rail.fadeOver);
  return { scale: still ? 1 : 1 - rail.shrink * t, opacity: 1 - rail.fade * t };
}

/**
 * The card nearest the centre at `offset`, of the first `count`. It stays `was` until the centre is
 * `slack` past the half-way point, so a finger resting there does not flicker the colours.
 */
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

/** The card the rail rests on at `offset`, or -1 between cards. */
export function railRestingAt(offset: number, slot: number, count: number) {
  'worklet';
  const i = Math.round(offset / slot);
  if (Math.abs(offset - i * slot) > 0.5) return -1;
  return Math.max(0, Math.min(count - 1, i));
}
