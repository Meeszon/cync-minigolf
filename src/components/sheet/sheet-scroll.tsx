import { useRef, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';

import { ScrollFade } from './scroll-fade';
import { useSheetDragContext } from './sheet-drag-context';

interface SheetScrollProps {
  fromEnd?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function SheetScroll({ fromEnd = false, contentStyle, children }: SheetScrollProps) {
  const { pan, heldByList } = useSheetDragContext();
  const scroller = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const scrolled = useSharedValue(0);
  const content = useSharedValue(0);
  const box = useSharedValue(0);
  const most = useDerivedValue(() => (box.get() > 0 ? content.get() - box.get() : 0));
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
  const toEnd = () => {
    if (fromEnd) scroller.current?.scrollToEnd({ animated: false });
  };
  return (
    <ScrollFade y={scrolled} most={most}>
      <GestureDetector gesture={list} touchAction="pan-y">
        <Animated.ScrollView
          ref={scroller}
          alwaysBounceVertical={false}
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onLayout={(event) => {
            box.set(event.nativeEvent.layout.height);
            toEnd();
          }}
          onContentSizeChange={(_width, height) => {
            content.set(height);
            toEnd();
          }}
          style={styles.scroll}
          contentContainerStyle={contentStyle}
        >
          {children}
        </Animated.ScrollView>
      </GestureDetector>
    </ScrollFade>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
});
