import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { yourOrderLayout as layout } from '../your-order-layout';
import { HalvesLine, PlainValue } from './plain-value';
import { StackHalf } from './stack-half';
import type { StackProps } from './stack-props';

const HEIGHT = 56;
const ICON = 18;

export const SPLIT_BAR_TALLER = HEIGHT - layout.tileHeight;

export function SplitBar({ place, card, cardRinged, onPlace, onCard }: StackProps) {
  const { colors } = useTheme();
  const half = { radius: HEIGHT / 2, pressedFill: colors.stepperFill, style: styles.half };
  return (
    <View style={[styles.bar, { backgroundColor: colors.stepperFill }]}>
      <StackHalf {...half} view={place} onPress={onPlace} testID="order-where">
        <PlainValue view={place} icon={ICON} />
      </StackHalf>
      <HalvesLine />
      <StackHalf {...half} view={card} ringed={cardRinged} onPress={onCard} testID="order-tile">
        <PlainValue view={card} icon={ICON} />
      </StackHalf>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  half: {
    height: HEIGHT,
    justifyContent: 'center',
  },
});
