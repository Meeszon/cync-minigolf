import { useCallback, useRef, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { maskGradient, paintMask, type MaskStop } from '../css-mask';
import { cosineRamp } from '../edge-fade-stops';
import { scrollEdges } from './scroll-edges';
import { sheetPartsLayout } from './sheet-layout';

interface ScrollFadeProps {
  y: SharedValue<number>;
  most: SharedValue<number>;
  children: ReactNode;
}

export function ScrollFade({ y, most, children }: ScrollFadeProps) {
  const node = useRef<ComponentRef<typeof View>>(null);
  const paint = useCallback((top: number, bottom: number) => {
    const { scrollFade } = sheetPartsLayout;
    const fromBottom = ([d, alpha]: readonly [number, number]): MaskStop => [
      `calc(100% - ${d}px)`,
      alpha,
    ];
    const stops = [
      ...cosineRamp(0, scrollFade, 1 - top, 1),
      ...cosineRamp(scrollFade, 0, 1, 1 - bottom).map(fromBottom),
    ];
    paintMask(node.current, [{ image: maskGradient(180, stops) }]);
  }, []);
  useAnimatedReaction(
    () => scrollEdges(y.get(), most.get()),
    ({ top, bottom }) => scheduleOnRN(paint, top, bottom),
    [paint],
  );
  return (
    <View ref={node} style={styles.shrinks}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shrinks: {
    flexShrink: 1,
  },
});
