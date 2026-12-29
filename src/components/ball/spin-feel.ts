import type { SpinHaptic } from '../motion/haptics';

import { awayFromHome, SPIN, type SpinState } from './spin';

const degrees = (n: number) => (n * Math.PI) / 180;

interface Tuning {
  detent: number;
  stretch: number;
  click: SpinHaptic;
  fast: { haptic: SpinHaptic; from: number; until: number };
  apart: number;
  catch: { haptic: SpinHaptic; speed: number };
  rest: { haptic: SpinHaptic; travelled: number; angle: number; speed: number; quiet: number };
}

export const SPIN_FEEL: Tuning = {
  detent: degrees(30),
  stretch: 0.07,
  click: 'tick',
  fast: { haptic: 'tap', from: 8, until: 7 },
  apart: 0.05,
  catch: { haptic: 'tap', speed: 4 },
  rest: {
    haptic: 'soft',
    travelled: degrees(120),
    angle: degrees(2.5),
    speed: 0.2,
    quiet: degrees(8),
  },
};

export interface SpinFeel {
  speed: number;
  fast: boolean;
  sinceHit: number;
  rolled: number;
  detents: number;
  travelled: number;
  held: boolean;
  caught: boolean;
}

export function restingFeel(): SpinFeel {
  'worklet';
  return {
    speed: 0,
    fast: false,
    sinceHit: SPIN_FEEL.apart,
    rolled: 0,
    detents: 0,
    travelled: 0,
    held: false,
    caught: false,
  };
}

export function resetFeel(f: SpinFeel): void {
  'worklet';
  Object.assign(f, restingFeel());
}

function hit(f: SpinFeel, haptic: SpinHaptic): SpinHaptic {
  'worklet';
  f.sinceHit = 0;
  f.detents = 0;
  return haptic;
}

export function stepFeel(f: SpinFeel, s: SpinState, seconds: number): SpinHaptic | null {
  'worklet';
  if (s.glide) {
    resetFeel(f);
    return null;
  }
  const { fast, rest } = SPIN_FEEL;
  const turned = Math.max(0, s.rolled - f.rolled);
  f.rolled = s.rolled;
  if (s.dragging && !f.held && f.speed >= SPIN_FEEL.catch.speed) f.caught = true;
  f.held = s.dragging;
  f.speed = turned / Math.max(0.001, Math.min(SPIN.maxStep, seconds));
  f.fast = f.speed >= (f.fast ? fast.until : fast.from);
  f.sinceHit += seconds;
  f.detents += turned / (SPIN_FEEL.detent + f.speed * SPIN_FEEL.stretch);
  f.travelled += turned;
  if (f.sinceHit < SPIN_FEEL.apart) return null;

  if (f.caught) {
    f.caught = false;
    return hit(f, SPIN_FEEL.catch.haptic);
  }
  const homing = s.settling && !s.longWay;
  const away = homing ? awayFromHome(s) : Infinity;
  if (away < rest.angle && f.speed < rest.speed) {
    const spun = f.travelled >= rest.travelled;
    f.travelled = 0;
    f.detents = 0;
    return spun ? hit(f, rest.haptic) : null;
  }
  if (away < rest.quiet || f.detents < 1) return null;
  return hit(f, f.fast ? fast.haptic : SPIN_FEEL.click);
}
