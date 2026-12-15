import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { maskGradient, maskStyle } from '@/components/css-mask';

import { cosineRamp, edgeFadeStops } from './fade-stops';

export interface Edges {
  /** Down from the top edge: where the content is still gone, and where it is whole. */
  topGone?: number;
  topFull: number;
  /** Up from the bottom edge: where the content is gone, and where it is still whole. */
  bottomGone: number;
  bottomFull: number;
}

/** The fade drawn in black: whole in the middle, easing out towards the top and bottom edges. */
export function FadeEdges(edges: Edges) {
  return <View style={[StyleSheet.absoluteFill, { backgroundImage: edgesMask(edges) }]} />;
}

interface EdgeFadeProps {
  /** Length of the fade at the top edge. */
  top: number;
  bottomGone: number;
  bottomFull: number;
  children: ReactNode;
}

/** Fills its parent and fades what scrolls in it towards the top and bottom edges. */
export function EdgeFade({ top, bottomGone, bottomFull, children }: EdgeFadeProps) {
  const mask = edgesMask({ topFull: top, bottomGone, bottomFull });
  return <View style={[StyleSheet.absoluteFill, maskStyle(mask)]}>{children}</View>;
}

const edgesMask = (edges: Edges) => maskGradient(180, edgeFadeStops(edges));

const ramp = (from: number, to: number) =>
  maskGradient(
    180,
    cosineRamp(0, 100, from, to).map(([at, alpha]) => [`${at}%`, alpha] as const),
  );

/** Cosine ramps, top to bottom: gone to whole, and whole to gone. */
export const fades = StyleSheet.create({
  in: {
    backgroundImage: ramp(0, 1),
  },
  out: {
    backgroundImage: ramp(1, 0),
  },
});
