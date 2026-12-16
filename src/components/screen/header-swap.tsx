import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { FadeSwapView } from '../motion';

export function HeaderSwap({
  swapped,
  before,
  after,
}: {
  swapped: boolean;
  before: ReactNode;
  after: ReactNode;
}) {
  return (
    <View>
      <FadeSwapView shown={!swapped}>{before}</FadeSwapView>
      <FadeSwapView shown={swapped} late style={StyleSheet.absoluteFill}>
        {after}
      </FadeSwapView>
    </View>
  );
}
