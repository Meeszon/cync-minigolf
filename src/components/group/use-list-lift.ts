import { useWindowDimensions } from 'react-native';
import {
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useKeyboardHeight } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

import type { GroupGeometry } from './group-geometry';

// Lifts the list just enough that the row being typed in sits `keyboardGap` above the keyboard.
export function useListLift(
  geometry: GroupGeometry,
  focusedRow: SharedValue<number>,
  visible: boolean,
) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const { rowHeight, rowGap, keyboardGap } = theme.layout;
  const row = useSharedValue(-1);
  const active = useDerivedValue(() => visible);

  useAnimatedReaction(
    () => focusedRow.get(),
    (next, before) => {
      if (next < 0) {
        row.set(-1);
        return;
      }
      const moving = keyboard.get() > 0 && before !== null && before >= 0;
      row.set(moving ? withTiming(next, { duration: 250 }) : next);
    },
  );
  // Once the keyboard is down and Your group has gone, no row is being typed in.
  useAnimatedReaction(
    () => keyboard.get() <= 0 && !active.get(),
    (idle) => {
      if (idle && focusedRow.get() >= 0) focusedRow.set(-1);
    },
  );

  const lift = useDerivedValue(() => {
    const kb = keyboard.get();
    const i = row.get();
    if (kb <= 0 || i < 0) return 0;
    const bottom =
      geometry.listTop.get() + (i + 1) * rowHeight + i * rowGap - geometry.scrollY.get();
    return Math.max(0, bottom + keyboardGap - (height - kb));
  });
  useAnimatedReaction(
    () => lift.get(),
    (now) => geometry.lift.set(now),
  );
  return lift;
}
