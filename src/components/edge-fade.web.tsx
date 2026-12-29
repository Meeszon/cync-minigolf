import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { maskGradient, maskStyle } from './css-mask';
import { cosineRamp, edgeFadeStops } from './edge-fade-stops';

export interface Edges {
  topGone?: number;
  topFull: number;
  bottomGone: number;
  bottomFull: number;
}

export function FadeEdges(edges: Edges) {
  return <View style={[StyleSheet.absoluteFill, { backgroundImage: edgesMask(edges) }]} />;
}

interface EdgeFadeProps {
  top: number;
  topFull: number;
  bottomGone: number;
  bottomFull: number;
  children: ReactNode;
}

export function EdgeFade({ top, topFull, bottomGone, bottomFull, children }: EdgeFadeProps) {
  const mask = edgesMask({ topFull, bottomGone, bottomFull });
  return <View style={[StyleSheet.absoluteFill, { top }, maskStyle(mask)]}>{children}</View>;
}

const edgesMask = (edges: Edges) => maskGradient(180, edgeFadeStops(edges));

const ramp = (from: number, to: number) =>
  maskGradient(
    180,
    cosineRamp(0, 100, from, to).map(([at, alpha]) => [`${at}%`, alpha] as const),
  );

export const fades = StyleSheet.create({
  in: {
    backgroundImage: ramp(0, 1),
  },
  out: {
    backgroundImage: ramp(1, 0),
  },
});
