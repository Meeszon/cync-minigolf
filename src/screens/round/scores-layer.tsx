import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { useGlideSwap } from '@/components/motion';
import { scoresLayout } from '@/components/scores/score-grid-layout';

/** Mounted from the start (hidden), so the first swap to Scores has nothing to build. */
export function ScoresLayer({
  shown,
  top,
  children,
}: {
  shown: boolean;
  top: number;
  children: ReactNode;
}) {
  const style = useGlideSwap(shown, shown ? 1 : -1);
  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.absolute, { top, left: scoresLayout.inset, right: scoresLayout.inset }, style]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
