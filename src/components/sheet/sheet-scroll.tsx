import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { useSheetDragContext } from './sheet-drag-context';

interface SheetScrollProps {
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function SheetScroll({ style, contentStyle, children }: SheetScrollProps) {
  const { pan, heldByList } = useSheetDragContext();
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
  });
  const list = useNativeGesture({
    requireToFail: pan,
    shouldCancelWhenOutside: false,
    delaysChildPressedState: false,
    onTouchesDown: () => {
      'worklet';
      heldByList.set(scrolled.get() > 1);
    },
  });
  return (
    <GestureDetector gesture={list} touchAction="pan-y">
      <Animated.ScrollView
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={[styles.scroll, style]}
        contentContainerStyle={contentStyle}
      >
        {children}
      </Animated.ScrollView>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
});
