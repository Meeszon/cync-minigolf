import { Platform } from 'react-native';

import type { Impact } from '../motion/haptics';

import { awayFromHome, SPIN, type SpinState } from './spin';

const degrees = (n: number) => (n * Math.PI) / 180;

interface Band {
  style: Impact;
  up: number;
  down: number;
}

const BANDS: readonly Band[] = [
  { style: 'light', up: 0, down: 0 },
  { style: 'medium', up: 2.5, down: 2 },
  { style: 'heavy', up: 7, down: 6 },
];

export const SPIN_FEEL = {
  bands: BANDS,
  detent: degrees(15),
  stretch: 0.03,
  minGap: Platform.OS === 'web' ? 0.11 : 0.04,
  catch: { style: 'rigid' as Impact, speed: 4 },
  rest: {
    style: 'heavy' as Impact,
    travelled: degrees(120),
    angle: degrees(2.5),
    speed: 0.2,
    quiet: degrees(8),
  },
};

export interface SpinFeel {
  speed: number;
  band: number;
  sinceHit: number;
  rolled: number;
  turned: number;
  travelled: number;
  held: boolean;
  caught: boolean;
}

export function restingFeel(): SpinFeel {
  'worklet';
  return {
    speed: 0,
    band: 0,
    sinceHit: SPIN_FEEL.minGap,
    rolled: 0,
    turned: 0,
    travelled: 0,
    held: false,
    caught: false,
  };
}

export function resetFeel(f: SpinFeel): void {
  'worklet';
  Object.assign(f, restingFeel());
}

function bandAt(speed: number, from: number): number {
  'worklet';
  const { bands } = SPIN_FEEL;
  let band = from;
  while (band < bands.length - 1 && speed >= bands[band + 1].up) band++;
  while (band > 0 && speed < bands[band].down) band--;
  return band;
}

function hit(f: SpinFeel, style: Impact): Impact {
  'worklet';
  f.sinceHit = 0;
  f.turned = 0;
  return style;
}

export function stepFeel(f: SpinFeel, s: SpinState, seconds: number): Impact | null {
  'worklet';
  if (s.glide) {
    resetFeel(f);
    return null;
  }
  const { rest } = SPIN_FEEL;
  const turned = Math.max(0, s.rolled - f.rolled);
  f.rolled = s.rolled;
  if (s.dragging && !f.held && f.speed >= SPIN_FEEL.catch.speed) f.caught = true;
  f.held = s.dragging;
  f.speed = turned / Math.max(0.001, Math.min(SPIN.maxStep, seconds));
  f.band = bandAt(f.speed, f.band);
  f.sinceHit += seconds;
  f.turned += turned;
  f.travelled += turned;
  if (f.sinceHit < SPIN_FEEL.minGap) return null;

  if (f.caught) {
    f.caught = false;
    return hit(f, SPIN_FEEL.catch.style);
  }
  const homing = s.settling && !s.longWay;
  const away = homing ? awayFromHome(s) : Infinity;
  if (away < rest.angle && f.speed < rest.speed) {
    const spun = f.travelled >= rest.travelled;
    f.travelled = 0;
    f.turned = 0;
    return spun ? hit(f, rest.style) : null;
  }
  if (away < rest.quiet || f.turned < SPIN_FEEL.detent + f.speed * SPIN_FEEL.stretch) return null;
  return hit(f, SPIN_FEEL.bands[f.band].style);
}
