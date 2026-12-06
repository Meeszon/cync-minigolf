import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  /** How far it shrinks while pressed: pills .97, round buttons and keys .95; none for fields. */
  press?: 'pill' | 'round' | 'none';
  /** A fill that fades in while pressed (the number pad's keys). */
  pressedFill?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/**
 * The press feedback every button shares (motion plan: `mo-press`, `mo-press-sm`, `jr-key`): it
 * shrinks a little under the finger, 160 ms ease-out each way. Under reduced motion it does not
 * scale; a pressed fill still fades.
 */
export function PressableScale({
  press = 'pill',
  pressedFill,
  style,
  children,
  disabled,
  onPressIn,
  onPressOut,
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
