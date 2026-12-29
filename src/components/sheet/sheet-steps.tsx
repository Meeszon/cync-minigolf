import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { bezier, glideInY, glideOutY, LeaveView, type GlideDirection } from '../motion';
import { sheetLayout } from './sheet-layout';

interface SheetStepsProps {
  open: boolean;
  step: string;
  dir: GlideDirection;
  inert?: boolean;
  cardHeight?: SharedValue<number>;
  children: ReactNode;
}

export function SheetSteps({
  open,
  step,
  dir,
  inert = false,
  cardHeight,
  children,
}: SheetStepsProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { height: screenHeight } = useWindowDimensions();
  const height = useSharedValue(0);
  const inView = useInView(open);
  const k = theme.motion.glide.title;

  const onLayout = (event: LayoutChangeEvent) => {
    const to = event.nativeEvent.layout.height;
    cardHeight?.set(to);
    if (!inView.current || reduceMotion) {
      height.set(to);
      return;
    }
    height.set(
      withTiming(to, { duration: sheetLayout.stepResize, easing: bezier(theme.motion.easing.out) }),
    );
  };
  const heightStyle = useAnimatedStyle(() => ({ height: height.get() }));

  return (
    <Animated.View style={[styles.clip, heightStyle]} pointerEvents={inert ? 'none' : 'auto'}>
      <LayoutAnimationConfig skipEntering skipExiting>
        <LeaveView
          key={step}
          onLayout={onLayout}
          entering={glideInY(dir, k, reduceMotion)}
          exiting={glideOutY(dir, 0, reduceMotion)}
          style={[styles.step, { maxHeight: screenHeight - sheetLayout.screenLeft }]}
        >
          {children}
        </LeaveView>
      </LayoutAnimationConfig>
    </Animated.View>
  );
}

function useInView(open: boolean) {
  const inView = useRef(false);
  useEffect(() => {
    if (!open) return;
    const settled = setTimeout(() => {
      inView.current = true;
    }, 100);
    return () => {
      clearTimeout(settled);
      inView.current = false;
    };
  }, [open]);
  return inView;
}

const styles = StyleSheet.create({
  clip: {
    marginTop: -sheetLayout.padTop,
    marginHorizontal: -sheetLayout.padX,
    marginBottom: -sheetLayout.padBottom,
    borderRadius: sheetLayout.radius,
    overflow: 'hidden',
  },
  step: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: sheetLayout.padTop,
    paddingHorizontal: sheetLayout.padX,
    paddingBottom: sheetLayout.padBottom,
  },
});
