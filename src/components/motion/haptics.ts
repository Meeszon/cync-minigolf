import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';

/** The app's only six haptics; what each means and when it plays: DECISIONS › Haptics. */
export type Haptic = 'tick' | 'soft' | 'tap' | 'thud' | 'success' | 'error';

export const HAPTIC_GAP_MS = 150;
/** The hole picker's rail only: a `tick` per card passed may follow this soon (DECISIONS › Haptics). */
export const RAIL_TICK_GAP_MS = 40;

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

/** Dropped with the app not in front, or too soon after the last one (unless louder than it). */
function buzz(haptic: Haptic, gap = HAPTIC_GAP_MS) {
  const state = AppState.currentState;
  if (state === 'background' || state === 'inactive') return;
  const now = Date.now();
  if (last && now - last.at < gap) {
    const wins = LOUD.includes(haptic) && !LOUD.includes(last.haptic);
    if (!wins) return;
  }
  last = { haptic, at: now };
  play[haptic]().catch(() => undefined);
}

export const haptics = {
  /** A value changed by one step. */
  tick: () => buzz('tick'),
  /** Something about someone else landed. */
  soft: () => buzz('soft'),
  /** Something you did settled, or the round moved on. */
  tap: () => buzz('tap'),
  /** About you, and it matters. */
  thud: () => buzz('thud'),
  /** Peak moments only. */
  success: () => buzz('success'),
  /** Refused. */
  error: () => buzz('error'),
};

/** A `tick` for each card the hole picker's rail passes, like a picker wheel's detents. */
export const railTick = () => buzz('tick', RAIL_TICK_GAP_MS);

/** For tests. */
export function resetHapticGate() {
  last = null;
}

/** Named by the landing each confirms (DECISIONS › Haptics in round). */
export const roundHaptics = {
  landing: haptics.tap,
  yourTurn: haptics.thud,
  turn: haptics.soft,
  newHole: haptics.tick,
  ballIn: haptics.thud,
  celebrate: haptics.success,
  /** The free-drink ticket lands in the Order tab. */
  stored: haptics.tap,
};

export type RoundHaptic = keyof typeof roundHaptics;
