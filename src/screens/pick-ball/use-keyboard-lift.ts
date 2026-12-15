import { useEffect } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useKeyboardHandler } from 'react-native-keyboard-controller';
import {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useKeyboardHeight } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

import { KEYBOARD_DOWN, liftOnTheWay } from './keyboard-travel';

// Lifts Your name just enough that the field (or its error) sits on the keyboard; the ball rises
// with it, but no higher than just under the header.
export function useKeyboardLift({
  nameTop,
  ballRoom,
  errorShown,
  heroLift,
}: {
  nameTop: number;
  ballRoom: number;
  errorShown: boolean;
  heroLift: SharedValue<number>;
}) {
  const { height } = useWindowDimensions();
  const theme = useTheme();
  const keyboard = useKeyboardHeight();
  const travel = useSharedValue(KEYBOARD_DOWN);
  const blockHeight = useSharedValue(0);
  const gap = theme.layout.keyboardGap;
  // The room TextField keeps for its error line under the field.
  const errorRoom = theme.spacing.xs + (theme.text.status.lineHeight ?? 0);
  const error = useSharedValue(errorShown ? 1 : 0);
  useEffect(() => {
    error.set(withTiming(errorShown ? 1 : 0, { duration: 200 }));
  }, [error, errorShown]);

  const lift = useDerivedValue(() => {
    if (blockHeight.get() === 0) return 0;
    const { toHeight } = travel.get();
    const bottom = nameTop + blockHeight.get() - errorRoom * (1 - error.get());
    const restingLift = toHeight > 0 ? Math.max(0, bottom + gap - (height - toHeight)) : 0;
    return liftOnTheWay(travel.get(), keyboard.get(), restingLift);
  });
  useKeyboardHandler(
    {
      onStart: (event) => {
        'worklet';
        travel.set({
          fromHeight: keyboard.get(),
          toHeight: event.height,
          fromLift: lift.get(),
        });
      },
    },
    [],
  );

  const ballLift = useDerivedValue(() => Math.min(lift.get(), Math.max(0, ballRoom)));
  useAnimatedReaction(
    () => ballLift.get(),
    (now) => heroLift.set(now),
  );

  return {
    block: useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] })),
    ball: useAnimatedStyle(() => ({ transform: [{ translateY: -ballLift.get() }] })),
    onBlockLayout: (event: LayoutChangeEvent) => blockHeight.set(event.nativeEvent.layout.height),
  };
}
