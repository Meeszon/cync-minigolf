import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { usePickedFade } from '@/components/sheet/choice-row';
import { orderSheetLayout as layout } from './order-sheets-layout';
import type { TipOption } from './tab-view';

interface TipChipsProps {
  options: readonly TipOption[];
  picked: number;
  onPick: (percent: number) => void;
}

export function TipChips({ options, picked, onPick }: TipChipsProps) {
  const copy = useCopy();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={copy.order.closing.tip}
      style={styles.chips}
    >
      {options.map((option) => (
        <TipChip
          key={option.percent}
          option={option}
          picked={option.percent === picked}
          onPress={() => onPick(option.percent)}
        />
      ))}
    </View>
  );
}

interface TipChipProps {
  option: TipOption;
  picked: boolean;
  onPress: () => void;
}

function TipChip({ option, picked, onPress }: TipChipProps) {
  const copy = useCopy();
  const theme = useTheme();
  const fade = usePickedFade(picked);
  return (
    <PressableScale
      press="round"
      onPress={onPress}
      accessibilityRole="radio"
      aria-checked={picked}
      accessibilityLabel={copy.order.closing.chip(option.label, option.amount)}
      testID={`tip-${option.percent}`}
      style={[styles.chip, { backgroundColor: theme.colors.listBox }]}
    >
      <ChipFace option={option} color={theme.colors.text} />
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.primaryFill }, fade]}
      >
        <ChipFace option={option} color={theme.colors.ink} />
      </Animated.View>
    </PressableScale>
  );
}

function ChipFace({ option, color }: { option: TipOption; color: string }) {
  return (
    <View style={styles.face}>
      <ThemedText variant="orderRowBold" color={color} numberOfLines={1}>
        {option.label}
      </ThemedText>
      <ThemedText
        variant="couponLine"
        color={color}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={styles.amount}
      >
        {option.amount}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    gap: layout.chipGap,
  },
  chip: {
    flex: 1,
    height: layout.chipHeight,
    borderRadius: layout.chipRadius,
    overflow: 'hidden',
  },
  face: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  amount: {
    opacity: 0.8,
    fontVariant: ['tabular-nums'],
  },
});
