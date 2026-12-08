import { StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { ItemPicture } from './item-picture';
import { TickingNumber } from './ticking-number';
import { yourOrderLayout as layout } from './your-order-layout';
import type { YourOrderLineView } from './your-order-view';

interface YourOrderLineProps {
  line: YourOrderLineView;
  onAdd: () => void;
  onRemove: () => void;
}

export function YourOrderLine({ line, onAdd, onRemove }: YourOrderLineProps) {
  const theme = useTheme();
  return (
    <View
      style={[styles.line, { borderRadius: theme.radii.xl, backgroundColor: theme.colors.listBox }]}
    >
      <ItemPicture item={line.item} size={layout.picture} />
      <View style={styles.text} accessible>
        <ThemedText variant="orderLineName" numberOfLines={1}>
          {line.name}
        </ThemedText>
        <View style={styles.price}>
          <ThemedText variant="listValue">{line.price}</ThemedText>
          {line.was ? (
            <ThemedText variant="couponLine" color={theme.colors.textTertiary} style={styles.was}>
              {line.was}
            </ThemedText>
          ) : null}
        </View>
      </View>
      <View style={styles.stepper}>
        <StepButton icon="minus" label={`One less ${line.name}`} onPress={onRemove} />
        <View style={styles.count} accessible accessibilityLabel={`${line.count} ${line.name}`}>
          <TickingNumber value={line.count} variant="orderCount" />
        </View>
        <StepButton icon="plus" label={`Add ${line.name}`} onPress={onAdd} />
      </View>
    </View>
  );
}

interface StepButtonProps {
  icon: 'minus' | 'plus';
  label: string;
  onPress: () => void;
}

function StepButton({ icon, label, onPress }: StepButtonProps) {
  const theme = useTheme();
  return (
    <PressableScale
      press="round"
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8 }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.button, { backgroundColor: theme.colors.stepperFill }]}
    >
      <Icon name={icon} size={layout.stepIcon} color={theme.colors.text} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  line: {
    height: layout.lineHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: layout.linePadLeft,
    paddingRight: layout.linePadRight,
  },
  text: {
    flex: 1,
    gap: 4,
  },
  price: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  was: {
    textDecorationLine: 'line-through',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  count: {
    width: layout.countWidth,
    alignItems: 'center',
  },
  button: {
    width: layout.stepButton,
    height: layout.stepButton,
    borderRadius: layout.stepButton / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
