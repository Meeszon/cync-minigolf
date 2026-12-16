import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { FadeEdges, fades, type Edges } from '@/components/edge-fade';
import { MaskedView } from '@/components/scores/score-grid-mask';
import { SEGMENTS } from '@/components/segmented-tabs';

import { menuLayout } from './order-menu-layout';

// The window under the tabs starts this far up their fade, so no hairline shows at the seam.
const SEAM = 1;

interface MenuMaskProps {
  edges: Edges;
  scrollY: SharedValue<number>;
  tabsTop: SharedValue<number>;
  strength: SharedValue<number>;
  children: ReactNode;
}

export function MenuMask({ edges, scrollY, tabsTop, strength, children }: MenuMaskProps) {
  const { height } = useWindowDimensions();
  const { aboveTabs, fade } = menuLayout.sticky;
  const tabs = SEGMENTS.height;
  const above = useDerivedValue(() => tabsTop.get() - aboveTabs);
  const below = useDerivedValue(() => tabsTop.get() + tabs + fade - SEAM);
  const fadeAt = useAnimatedStyle(() => ({ transform: [{ translateY: tabsTop.get() + tabs }] }));
  const solid = useAnimatedStyle(() => ({ opacity: 1 - strength.get() }));
  const screen = (
    <View style={{ height }}>
      <FadeEdges {...edges} />
    </View>
  );
  return (
    <MaskedView
      maskElement={
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Window edge={above} keep="above" scrollY={scrollY}>
            {screen}
          </Window>
          <Animated.View style={[styles.fade, { height: fade }, fadeAt]}>
            <View style={[StyleSheet.absoluteFill, fades.in]} />
            <Animated.View style={[StyleSheet.absoluteFill, styles.solid, solid]} />
          </Animated.View>
          <Window edge={below} keep="below" scrollY={scrollY}>
            {screen}
          </Window>
        </View>
      }
    >
      {children}
    </MaskedView>
  );
}

interface WindowProps {
  edge: SharedValue<number>;
  keep: 'above' | 'below';
  scrollY: SharedValue<number>;
  children: ReactNode;
}

function Window({ edge, keep, scrollY, children }: WindowProps) {
  const frame = useAnimatedStyle(() => ({ transform: [{ translateY: edge.get() }] }));
  const onScreen = useAnimatedStyle(() => ({
    transform: [{ translateY: scrollY.get() - edge.get() }],
  }));
  const [outer, inner] =
    keep === 'above'
      ? [styles.aboveFrame, styles.aboveChild]
      : [styles.belowFrame, styles.belowChild];
  return (
    <Animated.View style={[outer, frame]}>
      <Animated.View style={[inner, onScreen]}>{children}</Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  solid: {
    backgroundColor: 'black',
  },
  aboveFrame: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '-100%',
    height: '100%',
    overflow: 'hidden',
  },
  aboveChild: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '100%',
  },
  belowFrame: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  belowChild: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
});
