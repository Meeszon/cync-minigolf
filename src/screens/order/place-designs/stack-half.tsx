import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { usePickedFade } from '@/components/sheet/choice-row';
import { useTheme } from '@/theme/theme-provider';

import type { TileView } from '../your-order-view';

interface StackHalfProps {
  view: TileView;
  ringed?: boolean;
  radius: number;
  pressedFill?: string;
  onPress: () => void;
  testID: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function StackHalf({
  view,
  ringed = false,
  radius,
  pressedFill,
  onPress,
  testID,
  style,
  children,
}: StackHalfProps) {
  const theme = useTheme();
  const ring = usePickedFade(ringed);
  const boxShadow = `inset 0 0 0 2px ${theme.colors.fieldRingActive}`;
  return (
    <PressableScale
      press={pressedFill ? 'none' : 'pill'}
      pressedFill={pressedFill}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={view.said}
      accessibilityHint={view.hint}
      testID={testID}
      style={[styles.half, { borderRadius: radius }, style]}
    >
      {children}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow }, ring]}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  half: {
    flex: 1,
    minWidth: 0,
  },
});
