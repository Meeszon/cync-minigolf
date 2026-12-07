// The Hole in one moment as a plan: where everything is at time t on the moment's clock. Rebuilt
// from the App walkthrough's hioFrame / hioText / hioCard / hioVals (27 Nov), which draw it on one
// clock in the same frame loop as the dial; here one UI-thread clock drives every part. Pure
// worklets on plain numbers, so the timings are tested in Jest and run per frame on the UI thread.
//
// Two kinds (CONTEXT: Coupon):
// - coupon: the round's first hole in one. The hole opens, the ball drops in, the screen dims and
//   the free-drink ticket rises out of the hole, which shuts under it; "Hole in one!" bounces up
//   over it. It waits for "Order your drink" or "Keep playing"; either drops the ticket into the
//   Order tab, and then the turn passes.
// - later: any other. The hole opens, the ball drops in, the hole shuts, "Hole in one!" bounces up
//   in the player's colour where the ball was, with "<name> aced hole N" under it; 2.2 s later it
//   goes and the turn passes. No takeover.
//
// Times are in seconds. `back` is the time since a button was tapped, or negative before.
// Reduce Motion (the app's rule: nothing moves, scales or spins; what changes fades): the ball
// fades out where it is, and everything else fades in and out in place.

import {
  HOLE_BALL_IN,
  HOLE_CLOSE_AT,
  HOLE_IN_ONE,
  holeClosing,
  holeLook,
  holeOpening,
  holeShadow,
  holeSink,
} from '@/components/ball/hole-in-one';
import {
  clamp01,
  cubicBezier,
  easeInOutCubic,
  easeOut,
  easeOutBack,
  easeOutCubic,
  lerp,
} from '@/components/ball/easing';

export type MomentKind = 'coupon' | 'later';

/** Where the moment happens, in the screen's points. */
export interface MomentLayout {
  /** The live ball's centre (the dial's live spot) and radius. */
  ballX: number;
  ballY: number;
  radius: number;
  /** The coupon's resting centre (its x is the ball's). */
  couponY: number;
  /** The Order tab's centre: where the coupon drops. */
  orderX: number;
  orderY: number;
}

/** The camera over the green: sin and cos of its tilt (hioPutt's S and C). */
const S = 0.5;
const C = Math.sqrt(1 - S * S);

export const MOMENT = {
  /** The screen dims to rgba(7, 22, 12, 0.8) behind the coupon, over 0.35 s (io3). */
  dim: 0.8,
  dimIn: 0.35,
  /** After a tap it lifts over 0.6 s, from 0.05 s. */
  dimOutDelay: 0.05,
  dimOut: 0.6,
  /** Any later one: "Hole in one!" 0.1 s after the hole starts to close, held 2.2 s, out 0.22 s. */
  laterText: 0.1,
  hold: 2.2,
  exit: 0.22,
  /** The turn passes as the letters have gone, and the moment is over 0.86 s after that. */
  endAfterPass: 0.86,
  /** The coupon: rises 0.1–0.6 s after the hole starts to close (from 82 below the hole's middle
   * to 10 over the ball's spot, back-out 0.5), settles 0.7–1.12 s, 80% → full size. */
  riseAt: 0.1,
  rise: 0.5,
  riseFrom: 82,
  peak: 10,
  settleAt: 0.7,
  settle: 0.42,
  riseScale: 0.8,
  /** The hole shuts under it from 0.62 s over 0.22 s; the ticket is clipped by the hole till then. */
  shutAt: 0.62,
  shut: 0.22,
  /** Its title bounces up 0.86 s after the hole starts to close, from 36 below. */
  couponText: 0.86,
  couponRise: 36,
  /** After a tap: the ticket drops into the Order tab over 0.7 s; the turn passes at 0.5 s. */
  drop: 0.7,
  passAfterBack: 0.5,
  /** The letters: each 0.5 s on the pop curve, 35 ms apart; out 0.22 s, 12 ms apart, up 14. */
  letter: 0.5,
  letterStagger: 0.035,
  letterExitStagger: 0.012,
  letterLift: 14,
  /** "Alex aced hole 7": 0.5 s after the letters, over 0.3 s, up from 8. */
  lineAt: 0.5,
  line: 0.3,
  lineFrom: 8,
  /** The sheen across the ticket as it lands: 0.7 s on `move`, 330 across. */
  sheen: 0.7,
  sheenTravel: 330,
  /** The buttons: opacity 0.24 s ease-out, up from 14 over 0.36 s on `out`. */
  buttonFade: 0.24,
  buttonSlide: 0.36,
  buttonFrom: 14,
  /** The line under the ticket: opacity 0.22 s, up from 10 over 0.36 s. */
  subFade: 0.22,
  subFrom: 10,
  /** Reduce Motion: every fade, and how long after the pass the moment is over. */
  reduced: 0.2,
  reducedEnd: 0.3,
  /** A later one's letters start 20 under the hole's middle (see laterRise). */
  laterBelow: 20,
} as const;

const POP = [0.34, 1.56, 0.64, 1] as const;
const SETTLE = [0.3, 0, 0.2, 1.12] as const;
const MOVE = [0.45, 0, 0.2, 1] as const;
const CSS_EASE_OUT = [0, 0, 0.58, 1] as const;

function bez(c: readonly [number, number, number, number], x: number): number {
  'worklet';
  return cubicBezier(c[0], c[1], c[2], c[3], clamp01(x));
}

export interface MomentTimes {
  /** The hole starts to close (the ball is in); under Reduce Motion, the ball has faded. */
  closeAt: number;
  /** The coupon starts to rise (the list dims, the nav goes). */
  couponAt: number;
  /** The coupon has landed: its buttons take a tap. */
  waitAt: number;
  /** A later one: the turn passes. The coupon waits for a tap (Infinity). */
  passAt: number;
  /** After a tap: the turn passes, and the ticket is in the Order tab. */
  passAfterBack: number;
  dropAfterBack: number;
  /** The moment is over this long after the turn passed (the next ball has rolled in). */
  endAfterPass: number;
}

export function momentTimes(kind: MomentKind, reduced: boolean): MomentTimes {
  'worklet';
  const M = MOMENT;
  if (reduced) {
    const closeAt = M.reduced;
    return {
      closeAt,
      couponAt: closeAt,
      waitAt: closeAt + M.reduced,
      passAt: kind === 'later' ? closeAt + M.hold + M.reduced : Infinity,
      passAfterBack: M.reduced,
      dropAfterBack: M.reduced,
      endAfterPass: M.reducedEnd,
    };
  }
  const closeAt = HOLE_CLOSE_AT;
  return {
    closeAt,
    couponAt: closeAt + M.riseAt,
    waitAt: closeAt + M.settleAt + M.settle,
    passAt: kind === 'later' ? closeAt + M.laterText + M.hold + M.exit : Infinity,
    passAfterBack: M.passAfterBack,
    dropAfterBack: M.drop,
    endAfterPass: M.endAfterPass,
  };
}

/** How far below their place a later one's letters start: 20 under the hole's middle. */
export function laterRise(layout: MomentLayout): number {
  'worklet';
  return C * layout.radius + MOMENT.laterBelow;
}

/** The hole's middle on screen: a ball radius and a bit under the ball's centre. */
export function cupCentreY(layout: MomentLayout): number {
  'worklet';
  return layout.ballY + C * layout.radius;
}

export interface BallFrame {
  /** The open hole's radius, in ball radii (0: none). */
  hole: number;
  /** The ball's centre above the ground, in radii (1: resting). */
  sink: number;
  /** Its lean into the hole and back (radians about the view's x axis). */
  look: number;
  opacity: number;
  /** Its soft shadow, as a share of the dial's. */
  shadow: number;
}

/** The ball and the hole under it. */
export function ballAt(kind: MomentKind, reduced: boolean, t: number): BallFrame {
  'worklet';
  if (reduced) {
    const opacity = 1 - clamp01(t / MOMENT.reduced);
    return { hole: 0, sink: 1, look: 0, opacity, shadow: opacity };
  }
  const closeAt = HOLE_CLOSE_AT;
  let hole: number;
  if (t < closeAt) hole = holeOpening(t);
  else if (kind === 'later') hole = holeClosing(t - closeAt, HOLE_IN_ONE.close);
  else {
    const w = t - closeAt;
    hole = w < MOMENT.shutAt ? HOLE_IN_ONE.radius : holeClosing(w - MOMENT.shutAt, MOMENT.shut);
  }
  hole = Math.max(0, hole);
  const sink = holeSink(t);
  return {
    hole,
    sink,
    look: holeLook(t),
    opacity: sink > HOLE_IN_ONE.gone ? 1 : 0,
    shadow: holeShadow(hole, sink),
  };
}

export interface RingFrame {
  rx: number;
  ry: number;
  width: number;
  opacity: number;
}

/**
 * A ripple round the hole, in the player's colour: 0 as the ball goes in (the hole's own size,
 * 0.55 s), 1 a little puff as the hole shuts (40 × 20, 0.45 s). Each grows 110 wide on out-cubic
 * and fades; its line thins from its width + 1 to 1. None under Reduce Motion.
 */
export function ringAt(
  which: 0 | 1,
  kind: MomentKind,
  reduced: boolean,
  t: number,
  layout: MomentLayout,
): RingFrame {
  'worklet';
  const off = { rx: 0, ry: 0, width: 0, opacity: 0 };
  if (reduced) return off;
  const R = HOLE_IN_ONE.radius;
  const start =
    which === 0
      ? HOLE_BALL_IN
      : HOLE_CLOSE_AT + (kind === 'later' ? 0.22 : MOMENT.shutAt + MOMENT.shut);
  const duration = which === 0 ? 0.55 : 0.45;
  const w = which === 0 ? 2 * R * layout.radius : 40;
  const h = which === 0 ? 2 * R * layout.radius * S : 20;
  const line = which === 0 ? 3.4 : 3.2;
  const grow = 110;
  const p = (t - start) / duration;
  if (p < 0 || p > 1) return off;
  const e = easeOutCubic(p);
  return {
    rx: w / 2 + (grow * e) / 2,
    ry: h / 2 + (grow * e) / 4,
    width: line * (1 - p) + 1,
    opacity: 1 - p,
  };
}

/** How dark the screen is behind the coupon (0–0.8). A later one never dims. */
export function dimAt(kind: MomentKind, reduced: boolean, t: number, back: number): number {
  'worklet';
  if (kind === 'later') return 0;
  const M = MOMENT;
  const { closeAt } = momentTimes(kind, reduced);
  const w = t - closeAt;
  if (reduced) {
    const lift = back < 0 ? 0 : clamp01(back / M.reduced);
    return M.dim * clamp01(w / M.reduced) * (1 - lift);
  }
  const lift = back < 0 ? 0 : easeInOutCubic((back - M.dimOutDelay) / M.dimOut);
  return M.dim * easeInOutCubic(w / M.dimIn) * (1 - lift);
}

export interface CouponFrame {
  /** Its centre, and its size against its own (290 × 150). */
  x: number;
  y: number;
  scale: number;
  opacity: number;
  /** Still coming out of the hole: only what is above the hole's middle, or in the hole, shows. */
  clipped: boolean;
}

/** The free-drink ticket (the coupon kind only). */
export function couponAt(
  reduced: boolean,
  t: number,
  back: number,
  layout: MomentLayout,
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
  if (back >= 0) {
    // Into the Order tab: across on f, down on f², shrinking to 9%, fading over the last 15%.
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

export interface LetterFrame {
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
  const { closeAt } = momentTimes(kind, reduced);
  const start = reduced ? closeAt : closeAt + (kind === 'later' ? M.laterText : M.couponText);
  const since = t - start;
  let exit = -1;
  if (kind === 'later') {
    if (since > M.hold) exit = since - M.hold;
  } else if (back >= 0) exit = back;
  return { since, exit };
}

/**
 * One letter of "Hole in one!": up from below (the hole for a later one, 36 for the coupon's) on
 * the pop curve, from 30% of its size and turned -14°, each 35 ms after the one before; as it
 * goes, up 14 more and out, 12 ms apart.
 */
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

/** "Alex aced hole 7" under a later one's letters: in 0.5 s after them, up from 8; out with them. */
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

/**
 * A button (or the line) under the coupon: in once it has landed (`waitAt`), after `delay`
 * (Order your drink 0.06 s, Keep playing 0.12 s, the line 0); out the same way after a tap.
 */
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
  // unpacked, so `= MOMENT.buttonFade` threw there and closed the app (the coupon crash).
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

/** The line under the coupon ("On the house. Order it now…"): in and out with the buttons. */
export function subAt(reduced: boolean, t: number, back: number, waitAt: number) {
  'worklet';
  return buttonAt(reduced, 0, t, back, waitAt, MOMENT.subFade, MOMENT.subFrom);
}

/** The sheen across the ticket's right part as it lands: one pass, then out of sight. */
export function sheenAt(reduced: boolean, t: number, waitAt: number) {
  'worklet';
  if (reduced || t < waitAt) return { opacity: 0, x: 0 };
  return { opacity: 1, x: MOMENT.sheenTravel * bez(MOVE, (t - waitAt) / MOMENT.sheen) };
}
