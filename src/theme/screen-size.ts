/**
 * Bigger screens get more room, not a bigger design (DECISIONS › Screen sizes). Every layout was
 * tuned on the iPhone 13 mini; on a bigger screen sizes stay, the extra height is shared out
 * between a screen's gaps (`spread`), and only a few heroes grow a little (`grow`).
 */

/** The iPhone 13 mini, in points: the phone every layout was tuned on. */
const referenceScreen = { width: 375, height: 812, top: 50, bottom: 34 } as const;

/** The height between the mini's safe areas. */
const referenceRoom = referenceScreen.height - referenceScreen.top - referenceScreen.bottom;

/** Web and phones with no notch or home bar report 0; the edges still keep this much. */
const minInsets = { top: 17, bottom: 16 } as const;

export interface Insets {
  top: number;
  bottom: number;
}

export interface ScreenSize {
  width: number;
  height: number;
  /** The safe area, never under `minInsets`. */
  insets: Insets;
  /** Points of height more than the mini's between the insets; negative on a shorter screen. */
  roomY: number;
  /** How much bigger than the mini, the lesser of width and height; never under 1. */
  scale: number;
}

export function screenInsets(safe: Insets): Insets {
  return {
    top: Math.max(safe.top, minInsets.top),
    bottom: Math.max(safe.bottom, minInsets.bottom),
  };
}

export function screenSize(window: { width: number; height: number }, safe: Insets): ScreenSize {
  const insets = screenInsets(safe);
  const room = window.height - insets.top - insets.bottom;
  return {
    width: window.width,
    height: window.height,
    insets,
    roomY: room - referenceRoom,
    scale: Math.max(1, Math.min(window.width / referenceScreen.width, room / referenceRoom)),
  };
}

/** `size` grown by `share` of the screen's scale, at most `max` times: e.g. the round's ball. */
export function grow(
  size: number,
  scale: number,
  { share = 0.5, max = 1.1 }: { share?: number; max?: number } = {},
): number {
  return size * Math.min(max, 1 + (scale - 1) * share);
}

/**
 * Shares `room` (a screen's `roomY`, or what is left of it) between named gaps by weight, so the
 * parts keep their places relative to each other. No room, or less than none, adds nothing.
 */
export function spread<K extends string>(
  room: number,
  weights: Readonly<Record<K, number>>,
): Record<K, number> {
  const keys = Object.keys(weights) as K[];
  const total = keys.reduce((sum, k) => sum + weights[k], 0);
  const share = total > 0 ? Math.max(0, room) / total : 0;
  return Object.fromEntries(keys.map((k) => [k, weights[k] * share])) as Record<K, number>;
}
