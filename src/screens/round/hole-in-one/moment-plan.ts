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
import { clamp01, easeInOutCubic, easeOutCubic } from '@/components/motion/easing';

export type MomentKind = 'coupon' | 'later';

export interface MomentLayout {
  ballX: number;
  ballY: number;
  radius: number;
  couponY: number;
  orderX: number;
  orderY: number;
}

const TILT_SIN = 0.5;
const TILT_COS = Math.sqrt(1 - TILT_SIN * TILT_SIN);

export const MOMENT = {
  dim: 0.8,
  dimIn: 0.35,
  dimOutDelay: 0.05,
  dimOut: 0.6,
  laterText: 0.1,
  hold: 2.2,
  exit: 0.22,
  endAfterPass: 0.86,
  riseAt: 0.1,
  rise: 0.5,
  riseFrom: 82,
  peak: 10,
  settleAt: 0.7,
  settle: 0.42,
  riseScale: 0.8,
  shutAt: 0.62,
  shut: 0.22,
  couponText: 0.86,
  couponRise: 36,
  drop: 0.7,
  passAfterBack: 0.5,
  letter: 0.5,
  letterStagger: 0.035,
  letterExitStagger: 0.012,
  letterLift: 14,
  lineAt: 0.5,
  line: 0.3,
  lineFrom: 8,
  sheen: 0.7,
  buttonFade: 0.24,
  buttonSlide: 0.36,
  buttonFrom: 14,
  subFade: 0.22,
  subFrom: 10,
  reduced: 0.2,
  reducedEnd: 0.3,
  laterBelow: 20,
} as const;

export interface MomentTimes {
  closeAt: number;
  couponAt: number;
  waitAt: number;
  passAt: number;
  passAfterBack: number;
  dropAfterBack: number;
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

export function laterRise(layout: MomentLayout): number {
  'worklet';
  return TILT_COS * layout.radius + MOMENT.laterBelow;
}

export function cupCentreY(layout: MomentLayout): number {
  'worklet';
  return layout.ballY + TILT_COS * layout.radius;
}

interface BallFrame {
  hole: number;
  sink: number;
  look: number;
  opacity: number;
  shadow: number;
}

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

interface RingFrame {
  rx: number;
  ry: number;
  width: number;
  opacity: number;
}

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
  const h = which === 0 ? 2 * R * layout.radius * TILT_SIN : 20;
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

export function titleAt(kind: MomentKind, reduced: boolean): number {
  'worklet';
  const { closeAt } = momentTimes(kind, reduced);
  return reduced ? closeAt : closeAt + (kind === 'later' ? MOMENT.laterText : MOMENT.couponText);
}

export function hapticTimes(kind: MomentKind, reduced: boolean): { ballIn: number; title: number } {
  'worklet';
  return { ballIn: reduced ? Infinity : HOLE_BALL_IN, title: titleAt(kind, reduced) };
}
