import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';

export type Impact = 'light' | 'medium' | 'heavy' | 'rigid';
export type Haptic = 'tick' | 'soft' | 'tap' | 'thud' | 'success' | 'error';

export const HAPTIC_GAP_MS = 150;
export const RAIL_TICK_GAP_MS = 40;
export const SPIN_YIELD_MS = 350;
export const SPIN_LATE_MS = 80;

const LOUD: readonly Haptic[] = ['success', 'error'];

const play: Record<Haptic, () => Promise<void>> = {
  tick: () => Haptics.selectionAsync(),
  soft: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft),
  tap: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  thud: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
};

let last: { haptic: Haptic; at: number } | null = null;

const inFront = () => {
  const state = AppState.currentState;
  return state !== 'background' && state !== 'inactive';
};

function buzz(haptic: Haptic, gap = HAPTIC_GAP_MS) {
  if (!inFront()) return;
  const now = Date.now();
  if (last && now - last.at < gap) {
    const wins = LOUD.includes(haptic) && !LOUD.includes(last.haptic);
    if (!wins) return;
  }
  last = { haptic, at: now };
  play[haptic]().catch(() => undefined);
}

export const haptics = {
  tick: () => buzz('tick'),
  soft: () => buzz('soft'),
  tap: () => buzz('tap'),
  thud: () => buzz('thud'),
  success: () => buzz('success'),
  error: () => buzz('error'),
};

export const railTick = () => buzz('tick', RAIL_TICK_GAP_MS);

const impactStyles: Record<Impact, Haptics.ImpactFeedbackStyle> = {
  light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
  rigid: Haptics.ImpactFeedbackStyle.Rigid,
};

export function spinImpact(impact: Impact, firedAt: number) {
  const now = Date.now();
  if (!inFront() || now - firedAt > SPIN_LATE_MS) return;
  if (last && now - last.at < SPIN_YIELD_MS) return;
  Haptics.impactAsync(impactStyles[impact]).catch(() => undefined);
}

export function resetHapticGate() {
  last = null;
}

export const roundHaptics = {
  landing: haptics.tap,
  yourTurn: haptics.thud,
  turn: haptics.soft,
  newHole: haptics.tick,
  ballIn: haptics.thud,
  celebrate: haptics.success,
  stored: haptics.tap,
};

export type RoundHaptic = keyof typeof roundHaptics;
