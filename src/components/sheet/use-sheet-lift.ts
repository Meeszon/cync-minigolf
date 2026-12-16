import { useWindowDimensions } from 'react-native';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { useKeyboardHeight } from '../motion/use-keyboard-height';
import { useScreenInsets } from '../screen/use-screen-size';
import { sheetLayout } from './sheet-layout';

/** Rests a sheet just above the keyboard, or as high as fits under the status bar. */
export function useSheetLift() {
  const { layout } = useTheme();
  const insets = useScreenInsets();
  const { height: screenHeight } = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const cardHeight = useSharedValue(0);
  const room = screenHeight - insets.top - sheetLayout.inset;
  const gap = layout.keyboardGap - sheetLayout.inset;

  const lift = useDerivedValue(() =>
    Math.max(0, Math.min(keyboard.get() + gap, room - cardHeight.get())),
  );
  return { lift, cardHeight };
}
