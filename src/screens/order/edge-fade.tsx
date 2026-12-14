import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { MaskedView } from '@/components/scores/score-grid-mask';

const STEPS = 14;
const cosineFade = (from: number, to: number) =>
  `linear-gradient(180deg, ${Array.from({ length: STEPS + 1 }, (_, i) => {
    const eased = (1 - Math.cos((Math.PI * i) / STEPS)) / 2;
    const alpha = from + (to - from) * eased;
    return `rgba(0,0,0,${alpha.toFixed(3)}) ${((100 * i) / STEPS).toFixed(2)}%`;
  }).join(', ')})`;

export interface Edges {
  /** Down from the top edge: where the content is still gone, and where it is whole. */
  topGone?: number;
  topFull: number;
  /** Up from the bottom edge: where the content is gone, and where it is still whole. */
  bottomGone: number;
  bottomFull: number;
}

/** A mask that fills its parent: whole in the middle, easing out towards the top and bottom edges. */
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
  /** Length of the fade at the top edge. */
  top: number;
  bottomGone: number;
  bottomFull: number;
  children: ReactNode;
}

/** Fills its parent and fades what scrolls in it towards the top and bottom edges. */
export function EdgeFade({ top, bottomGone, bottomFull, children }: EdgeFadeProps) {
  return (
    <MaskedView
      style={StyleSheet.absoluteFill}
      maskElement={<FadeEdges topFull={top} bottomGone={bottomGone} bottomFull={bottomFull} />}
    >
      {children}
    </MaskedView>
  );
}

/** Cosine ramps, top to bottom: gone to whole, and whole to gone. */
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
