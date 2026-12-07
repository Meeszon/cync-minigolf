import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { useGlideSwap } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

/**
 * Scores' card under the header: in from 24 below (260 ms from 80) as the hole goes, out 12 down
 * going back. Mounted from the start (hidden), so the first swap has nothing to build.
 */
export function ScoresLayer({
  shown,
  top,
  children,
}: {
  shown: boolean;
  top: number;
  children: ReactNode;
}) {
  const theme = useTheme();
  const style = useGlideSwap(shown, shown ? 1 : -1);
  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.absolute, { top, left: theme.scores.inset, right: theme.scores.inset }, style]}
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
