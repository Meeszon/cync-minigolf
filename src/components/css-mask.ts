import type { ViewStyle } from 'react-native';

/** Down or across a box: where (px, or any CSS length) and how much shows, 0 to 1. */
export type MaskStop = readonly [at: number | string, alpha: number];

export interface MaskLayer {
  image: string;
  /** CSS mask-size and mask-position; the whole box when left out. */
  size?: string;
  position?: string;
}

export function maskGradient(angle: number, stops: readonly MaskStop[]): string {
  const list = stops.map(
    ([at, alpha]) => `rgba(0,0,0,${alpha.toFixed(3)}) ${typeof at === 'number' ? `${at}px` : at}`,
  );
  return `linear-gradient(${angle}deg, ${list.join(', ')})`;
}

/** A still mask as a style: react-native-web passes it through, prefixed. */
export function maskStyle(image: string): ViewStyle {
  return { maskImage: image, maskRepeat: 'no-repeat' } as ViewStyle;
}

/** Web only: paints a moving mask straight onto a View's element, skipping React per frame. */
export function paintMask(view: unknown, layers: readonly MaskLayer[]) {
  const style = (view as HTMLElement | null)?.style;
  if (!style) return;
  const join = (pick: (l: MaskLayer) => string) => layers.map(pick).join(', ');
  const props = {
    'mask-image': join((l) => l.image),
    'mask-size': join((l) => l.size ?? '100% 100%'),
    'mask-position': join((l) => l.position ?? '0 0'),
    'mask-repeat': join(() => 'no-repeat'),
  };
  for (const [name, value] of Object.entries(props)) {
    style.setProperty(name, value);
    style.setProperty(`-webkit-${name}`, value);
  }
}
