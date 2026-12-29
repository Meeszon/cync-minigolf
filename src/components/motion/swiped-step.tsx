import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';

import { useSwipedPage } from './page-swipe';
import { fadeUnder } from './swipe';

export function useFollowStyle(offset: SharedValue<number>) {
  const { width } = useWindowDimensions();
  return useAnimatedStyle(() => ({
    opacity: fadeUnder(offset.get(), width, motion.pageSwipe.fade),
    transform: [{ translateX: offset.get() }],
  }));
}

interface SwipedStepProps {
  step: number;
  children: ReactNode;
}

export function SwipedStep({ step, children }: SwipedStepProps) {
  const swipe = useSwipedPage();
  return swipe ? (
    <Follows step={step} drag={swipe.drag} dragged={swipe.dragged}>
      {children}
    </Follows>
  ) : (
    children
  );
}

function Follows({
  step,
  drag,
  dragged,
  children,
}: SwipedStepProps & { drag: SharedValue<number>; dragged: SharedValue<number> }) {
  const offset = useDerivedValue(() => (dragged.get() === step ? drag.get() : 0));
  const style = useFollowStyle(offset);
  return (
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}
