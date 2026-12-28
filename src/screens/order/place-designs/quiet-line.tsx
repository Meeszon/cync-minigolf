import { StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { StackTile, TileEnd } from '../stack-tile';
import { yourOrderLayout as layout } from '../your-order-layout';
import type { StackProps } from './stack-props';

const LINE = 44;

export const QUIET_LINE_TALLER = LINE - layout.gap;

export function QuietLine({ place, card, cardRinged, onPlace, onCard }: StackProps) {
  const theme = useTheme();
  return (
    <View>
      <PressableScale
        onPress={onPlace}
        accessibilityRole="button"
        accessibilityLabel={place.said}
        testID="order-where"
        style={styles.line}
      >
        <ThemedText variant="couponLine" color={theme.colors.textSecondary}>
          {place.label}
        </ThemedText>
        <ThemedText variant="orderNoteBold" numberOfLines={1} style={styles.value}>
          {place.value}
        </ThemedText>
        <TileEnd amount={null} />
      </PressableScale>
      <StackTile view={card} ringed={cardRinged} onPress={onCard} testID="order-tile" />
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    height: LINE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: layout.noteInset,
    paddingRight: layout.tile.padRight,
  },
  value: {
    flex: 1,
  },
});
