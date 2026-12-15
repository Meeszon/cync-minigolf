import type { ReactNode, Ref } from 'react';
import {
  Pressable,
  type PressableProps,
  type HostInstance,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type AnimatedStyle,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  /** How far it shrinks while pressed. */
  press?: 'pill' | 'round' | 'none';
  /** A fill that fades in while pressed. */
  pressedFill?: string;
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  children?: ReactNode;
  ref?: Ref<HostInstance>;
}

/** The press feedback every button shares. Under reduced motion it does not scale; a fill still fades. */
export function PressableScale({
  press = 'pill',
  pressedFill,
  style,
  children,
  disabled,
  onPressIn,
  onPressOut,
  ref,
  ...props
}: PressableScaleProps) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const scaleTo = press === 'none' ? 1 : motion.press[press];
  const easing = bezier(motion.easing.out);
  const fill = pressedFill ?? 'transparent';

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : 1 + (scaleTo - 1) * pressed.get() }],
    ...(pressedFill && {
      backgroundColor: interpolateColor(pressed.get(), [0, 1], ['rgba(255,255,255,0)', fill]),
    }),
  }));

  return (
    <AnimatedPressable
      {...props}
      ref={ref}
      disabled={disabled}
      onPressIn={(event) => {
        pressed.set(withTiming(1, { ...evenWhenReduced, duration: motion.duration.fast, easing }));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.set(
          withTiming(0, {
            ...evenWhenReduced,
            duration: motion.duration.fast,
            easing: Easing.out(Easing.ease),
          }),
        );
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}
