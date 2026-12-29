import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { MaskedView } from './scores/score-grid-mask';

const STEPS = 14;
const cosineFade = (from: number, to: number) =>
  `linear-gradient(180deg, ${Array.from({ length: STEPS + 1 }, (_, i) => {
    const eased = (1 - Math.cos((Math.PI * i) / STEPS)) / 2;
    const alpha = from + (to - from) * eased;
    return `rgba(0,0,0,${alpha.toFixed(3)}) ${((100 * i) / STEPS).toFixed(2)}%`;
  }).join(', ')})`;

export interface Edges {
  topGone?: number;
  topFull: number;
  bottomGone: number;
  bottomFull: number;
}

export function FadeEdges({ topGone = 0, topFull, bottomGone, bottomFull }: Edges) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={{ height: topGone }} />
      <View style={[fades.in, { height: topFull - topGone }]} />
      <View style={styles.whole} />
      <View style={[fades.out, { height: bottomFull - bottomGone }]} />
      <View style={{ height: bottomGone }} />
    </View>
  );
}

interface EdgeFadeProps {
  top: number;
  topFull: number;
  bottomGone: number;
  bottomFull: number;
  children: ReactNode;
}

export function EdgeFade({ top, topFull, bottomGone, bottomFull, children }: EdgeFadeProps) {
  return (
    <MaskedView
      style={[StyleSheet.absoluteFill, { top }]}
      maskElement={<FadeEdges topFull={topFull} bottomGone={bottomGone} bottomFull={bottomFull} />}
    >
      {children}
    </MaskedView>
  );
}

export const fades = StyleSheet.create({
  in: {
    backgroundImage: cosineFade(0, 1),
  },
  out: {
    backgroundImage: cosineFade(1, 0),
  },
});

const styles = StyleSheet.create({
  whole: {
    flex: 1,
    backgroundColor: 'black',
  },
});
