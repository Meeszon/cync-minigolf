import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { MaskedView } from '@/components/scores/score-grid-mask';

const STEPS = 14;
const COSINE_STOPS = Array.from({ length: STEPS + 1 }, (_, i) => {
  const alpha = (1 + Math.cos((Math.PI * i) / STEPS)) / 2;
  return `rgba(0,0,0,${alpha.toFixed(3)}) ${((100 * i) / STEPS).toFixed(2)}%`;
}).join(', ');

interface EdgeFadeProps {
  /** Length of the fade at the top edge. */
  top: number;
  /** Above the bottom edge: where the content is gone, and where it is still whole. */
  bottomGone: number;
  bottomFull: number;
  children: ReactNode;
}

/** Fills its parent and fades what scrolls in it towards the top and bottom edges. */
export function EdgeFade({ top, bottomGone, bottomFull, children }: EdgeFadeProps) {
  return (
    <MaskedView
      style={StyleSheet.absoluteFill}
      maskElement={
        <View style={StyleSheet.absoluteFill}>
          <View style={[styles.top, { height: top }]} />
          <View style={styles.whole} />
          <View style={[styles.bottom, { height: bottomFull - bottomGone }]} />
          <View style={{ height: bottomGone }} />
        </View>
      }
    >
      {children}
    </MaskedView>
  );
}

const styles = StyleSheet.create({
  top: {
    backgroundImage: 'linear-gradient(180deg, transparent, black)',
  },
  whole: {
    flex: 1,
    backgroundColor: 'black',
  },
  bottom: {
    backgroundImage: `linear-gradient(180deg, ${COSINE_STOPS})`,
  },
});
