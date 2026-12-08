import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';

/** The app's only six haptics (DECISIONS › Haptics). Nothing else calls expo-haptics. */
export type Haptic = 'tick' | 'soft' | 'tap' | 'thud' | 'success' | 'error';

/** Within this window of the last haptic a new one is dropped, unless it is a louder one. */
export const HAPTIC_GAP_MS = 150;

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

/**
 * Plays `haptic` unless the app is not in front, or another one played under `HAPTIC_GAP_MS`
 * ago. A success or error still plays over a quieter one in that window, never over each other.
 */
function buzz(haptic: Haptic) {
  const state = AppState.currentState;
  if (state === 'background' || state === 'inactive') return;
  const now = Date.now();
  if (last && now - last.at < HAPTIC_GAP_MS) {
    const wins = LOUD.includes(haptic) && !LOUD.includes(last.haptic);
    if (!wins) return;
  }
  last = { haptic, at: now };
  play[haptic]().catch(() => undefined);
}

export const haptics = {
  /** A value changed by one step: a stepper, a dial, a page snapping. */
  tick: () => buzz('tick'),
  /** Something about someone else landed: another player's ball, a friend joining. */
  soft: () => buzz('soft'),
  /** Something you did settled, or the round moved on. */
  tap: () => buzz('tap'),
  /** About you, and it matters: your turn, your ball in the cup. */
  thud: () => buzz('thud'),
  /** Peak moments only: joined, hole in one, winner crowned, round closed. */
  success: () => buzz('success'),
  /** Refused: a wrong code, a ball taken, every shake. */
  error: () => buzz('error'),
};

/** Forgets the last haptic, so tests start with an open gate. */
export function resetHapticGate() {
  last = null;
}

/** The round's haptics, named by what they confirm (DECISIONS › Haptics in round). */
export const roundHaptics = {
  /** The first ball settles on the tee: the round is on. */
  landing: haptics.tap,
  /** The highlight lands on this phone's player. */
  yourTurn: haptics.thud,
  /** The next player's ball rolls into the live spot. */
  turn: haptics.soft,
  /** The nav number rolls on to the next hole, like a dial's detent. */
  newHole: haptics.tick,
  /** A hole in one: the ball drops into the cup. */
  ballIn: haptics.thud,
  /** A hole in one: "Hole in one!" pops up. */
  celebrate: haptics.success,
  /** The free-drink ticket lands in the Order tab. */
  stored: haptics.tap,
};

export type RoundHaptic = keyof typeof roundHaptics;
