// What rises over the green, as pure worklets on the plan's clock; `back` is time since a tap.

import {
  clamp01,
  cubicBezier,
  easeInOutCubic,
  easeOut,
  easeOutBack,
  lerp,
} from '@/components/ball/easing';

import {
  MOMENT,
  cupCentreY,
  laterRise,
  momentTimes,
  titleAt,
  type MomentKind,
  type MomentLayout,
} from './moment-plan';

const POP = [0.34, 1.56, 0.64, 1] as const;
const SETTLE = [0.3, 0, 0.2, 1.12] as const;
const MOVE = [0.45, 0, 0.2, 1] as const;
const CSS_EASE_OUT = [0, 0, 0.58, 1] as const;

function bez(c: readonly [number, number, number, number], x: number): number {
  'worklet';
  return cubicBezier(c[0], c[1], c[2], c[3], clamp01(x));
}

interface CouponFrame {
  /** Its centre, and its scale. */
  x: number;
  y: number;
  scale: number;
  opacity: number;
  /** Still coming out of the hole: only what is above the hole's middle, or in the hole, shows. */
  clipped: boolean;
}

/** The free-drink ticket (the coupon kind only). `ordered`: the tap was Order your drink. */
export function couponAt(
  reduced: boolean,
  t: number,
  back: number,
  layout: MomentLayout,
  ordered: boolean,
): CouponFrame {
  'worklet';
  const M = MOMENT;
  const { closeAt } = momentTimes('coupon', reduced);
  const w = t - closeAt;
  const x = layout.ballX;
  if (reduced) {
    const out = back < 0 ? 0 : clamp01(back / M.reduced);
    return {
      x,
      y: layout.couponY,
      scale: 1,
      opacity: clamp01(w / M.reduced) * (1 - out),
      clipped: false,
    };
  }
  // No flight to the tab: Order comes over it with its own ticket in place.
  if (back >= 0 && ordered) {
    const opacity = 1 - clamp01(back / M.exit);
    return { x, y: layout.couponY, scale: 1, opacity, clipped: false };
  }
  if (back >= 0) {
    const f = easeInOutCubic(back / M.drop);
    return {
      x: lerp(x, layout.orderX, f),
      y: lerp(layout.couponY, layout.orderY, f * f),
      scale: lerp(1, 0.09, Math.pow(f, 0.8)),
      opacity: f >= 1 ? 0 : 1 - clamp01((f - 0.85) / 0.15),
      clipped: false,
    };
  }
  const u1 = (w - M.riseAt) / M.rise;
  if (u1 <= 0) return { x, y: layout.couponY, scale: M.riseScale, opacity: 0, clipped: true };
  const u2 = (w - M.settleAt) / M.settle;
  const peak = layout.ballY - M.peak;
  const y =
    u2 > 0
      ? lerp(peak, layout.couponY, bez(SETTLE, u2))
      : lerp(cupCentreY(layout) + M.riseFrom, peak, easeOutBack(u1, 0.5));
  const shut = (w - M.shutAt) / M.shut;
  return {
    x,
    y,
    scale: lerp(M.riseScale, 1, easeInOutCubic(u2)),
    opacity: 1,
    clipped: shut < 0.02,
  };
}

interface LetterFrame {
  opacity: number;
  /** Below its place, in points (negative: above, as it leaves). */
  y: number;
  scale: number;
  /** Degrees. */
  rotate: number;
}
/** Seconds since the letters started (negative before), and since they started to go (or -1). */
function letterClock(kind: MomentKind, reduced: boolean, t: number, back: number) {
  'worklet';
  const M = MOMENT;
  const since = t - titleAt(kind, reduced);
  let exit = -1;
  if (kind === 'later') {
    if (since > M.hold) exit = since - M.hold;
  } else if (back >= 0) exit = back;
  return { since, exit };
}

/** One letter of "Hole in one!", the i-th. */
export function letterAt(
  kind: MomentKind,
  reduced: boolean,
  i: number,
  t: number,
  back: number,
  layout: MomentLayout,
): LetterFrame {
  'worklet';
  const M = MOMENT;
  const { since, exit } = letterClock(kind, reduced, t, back);
  if (since <= 0) return { opacity: 0, y: 0, scale: 1, rotate: 0 };
  if (reduced) {
    const out = exit < 0 ? 0 : clamp01(exit / M.reduced);
    return { opacity: clamp01(since / M.reduced) * (1 - out), y: 0, scale: 1, rotate: 0 };
  }
  const rise = kind === 'later' ? laterRise(layout) : M.couponRise;
  const p = clamp01((since - i * M.letterStagger) / M.letter);
  const e = bez(POP, p);
  let y = rise * (1 - e);
  let scale = 0.3 + 0.7 * e;
  let opacity = clamp01(p / 0.4);
  if (exit >= 0) {
    const q = clamp01((exit - i * M.letterExitStagger) / M.exit);
    const q2 = q * q;
    y -= M.letterLift * q2;
    opacity *= 1 - q;
    scale *= 1 - 0.08 * q2;
  }
  return { opacity, y, scale, rotate: -14 * (1 - e) };
}

/** "Alex aced hole 7" under a later one's letters. */
export function lineAt(
  kind: MomentKind,
  reduced: boolean,
  t: number,
  back: number,
): { opacity: number; y: number } {
  'worklet';
  const M = MOMENT;
  const { since, exit } = letterClock(kind, reduced, t, back);
  if (reduced) {
    const out = exit < 0 ? 0 : clamp01(exit / M.reduced);
    return { opacity: clamp01(since / M.reduced) * (1 - out), y: 0 };
  }
  let opacity = clamp01((since - M.lineAt) / M.line);
  let y = M.lineFrom * Math.pow(1 - opacity, 3);
  if (exit >= 0) {
    const q = clamp01(exit / M.exit);
    opacity *= 1 - q;
    y -= 10 * q * q;
  }
  return { opacity, y };
}

/** A button (or the line) under the coupon: in once it has landed, after `delay`. */
export function buttonAt(
  reduced: boolean,
  delay: number,
  t: number,
  back: number,
  waitAt: number,
  fadeFor?: number,
  fromFor?: number,
): { opacity: number; y: number } {
  'worklet';
  const M = MOMENT;
  // Not default parameters: on the UI thread a worklet's defaults run before its closure is
  // unpacked, so reading MOMENT there crashes the app (DECISIONS: the coupon crash).
  const fade = fadeFor ?? M.buttonFade;
  const from = fromFor ?? M.buttonFrom;
  if (reduced) {
    const shown = clamp01((t - waitAt) / M.reduced);
    const out = back < 0 ? 0 : clamp01(back / M.reduced);
    return { opacity: shown * (1 - out), y: 0 };
  }
  const since = t - waitAt - delay;
  let opacity = bez(CSS_EASE_OUT, since / fade);
  let lift = easeOut(clamp01(since / M.buttonSlide));
  if (since <= 0) {
    opacity = 0;
    lift = 0;
  }
  if (back >= 0) {
    const out = back - delay;
    if (out > 0) {
      opacity *= 1 - bez(CSS_EASE_OUT, out / fade);
      lift *= 1 - easeOut(clamp01(out / M.buttonSlide));
    }
  }
  return { opacity, y: from * (1 - lift) };
}

/** The line under the coupon: in and out with the buttons. */
export function subAt(reduced: boolean, t: number, back: number, waitAt: number) {
  'worklet';
  return buttonAt(reduced, 0, t, back, waitAt, MOMENT.subFade, MOMENT.subFrom);
}

/** The sheen across the ticket as it lands: one pass, `travel` long. */
export function sheenAt(reduced: boolean, t: number, waitAt: number, travel: number) {
  'worklet';
  if (reduced || t < waitAt) return { opacity: 0, x: 0 };
  return { opacity: 1, x: travel * bez(MOVE, (t - waitAt) / MOMENT.sheen) };
}
