import { createContext, use, useEffect, useMemo, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, useNativeGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';

import { motion } from '@/theme/motion';

import { usePageSwipe } from './use-page-swipe';

interface Swipe {
  pan: PanGesture;
  scrolled: SharedValue<boolean>;
  drag: SharedValue<number>;
  dragged: SharedValue<number>;
}

const SwipeContext = createContext<Swipe | null>(null);

export function useSwipedPage(): Swipe | null {
  return use(SwipeContext);
}

interface PageSwipeProps {
  shown?: boolean;
  enabled?: boolean;
  onLeft?: () => void;
  onRight?: () => void;
  fromEdge?: boolean;
  step?: number;
  sidewaysScroll?: boolean;
  top: number;
  bottom?: number;
  children: ReactNode;
}

export function PageSwipe({
  shown = true,
  enabled = true,
  onLeft,
  onRight,
  fromEdge = false,
  step = 0,
  sidewaysScroll = false,
  top,
  bottom = 0,
  children,
}: PageSwipeProps) {
  const { pan, scrolled, drag, dragged, style } = usePageSwipe({
    shown,
    enabled,
    onLeft,
    onRight,
    fromEdge,
    step,
    sidewaysScroll,
  });
  const swipe = useMemo(() => ({ pan, scrolled, drag, dragged }), [drag, dragged, pan, scrolled]);
  return (
    <SwipeContext value={swipe}>
      <GestureDetector gesture={pan} touchAction="pan-y">
        <Animated.View
          pointerEvents={shown ? 'box-none' : 'none'}
          style={[StyleSheet.absoluteFill, style]}
        >
          {/* Takes the finger where the page is empty; iOS drops a view without collapsable={false}. */}
          <View
            collapsable={false}
            style={[styles.empty, { top, bottom }, fromEdge && { width: motion.pageSwipe.edge }]}
          />
          {children}
        </Animated.View>
      </GestureDetector>
    </SwipeContext>
  );
}

interface EdgeBackProps {
  shown?: boolean;
  enabled?: boolean;
  step?: number;
  onBack: () => void;
  top: number;
  children: ReactNode;
}

export function EdgeBack({ onBack, ...props }: EdgeBackProps) {
  if (Platform.OS === 'web') return props.children;
  return <PageSwipe {...props} fromEdge onLeft={onBack} />;
}

export function SidewaysScroll({ x, children }: { x: SharedValue<number>; children: ReactNode }) {
  const swipe = useSwipedPage();
  return swipe ? (
    <ScrollFirst swipe={swipe} x={x}>
      {children}
    </ScrollFirst>
  ) : (
    children
  );
}

function ScrollFirst({
  swipe: { pan, scrolled },
  x,
  children,
}: {
  swipe: Swipe;
  x: SharedValue<number>;
  children: ReactNode;
}) {
  // A browser takes every sideways move on a scroller for itself, so there the page never turns.
  const always = Platform.OS === 'web';
  const native = useNativeGesture({ requireToFail: pan });
  useAnimatedReaction(
    () => always || x.get() > 1,
    (now) => scrolled.set(now),
  );
  useEffect(() => () => scrolled.set(false), [scrolled]);
  return always ? children : <GestureDetector gesture={native}>{children}</GestureDetector>;
}

const styles = StyleSheet.create({
  empty: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
