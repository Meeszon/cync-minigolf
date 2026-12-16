const referenceScreen = { width: 375, height: 812, top: 50, bottom: 34 } as const;

const referenceRoom = referenceScreen.height - referenceScreen.top - referenceScreen.bottom;

const minInsets = { top: 17, bottom: 16 } as const;

export interface Insets {
  top: number;
  bottom: number;
}

export interface ScreenSize {
  width: number;
  height: number;
  insets: Insets;
  roomY: number;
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

export function grow(
  size: number,
  scale: number,
  { share = 0.5, max = 1.1 }: { share?: number; max?: number } = {},
): number {
  return size * Math.min(max, 1 + (scale - 1) * share);
}

export function spread<K extends string>(
  room: number,
  weights: Readonly<Record<K, number>>,
): Record<K, number> {
  const keys = Object.keys(weights) as K[];
  const total = keys.reduce((sum, k) => sum + weights[k], 0);
  const share = total > 0 ? Math.max(0, room) / total : 0;
  return Object.fromEntries(keys.map((k) => [k, weights[k] * share])) as Record<K, number>;
}
