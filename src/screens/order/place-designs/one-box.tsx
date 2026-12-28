import { StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { Rule } from '../money-rows';
import { TileEnd, TileRing } from '../stack-tile';
import { yourOrderLayout as layout } from '../your-order-layout';
import type { TileView } from '../your-order-view';
import type { StackProps } from './stack-props';

const ROW = 48;

export const ONE_BOX_TALLER = 2 * ROW - layout.tileHeight;

export function OneBox({ place, card, cardRinged, onPlace, onCard }: StackProps) {
  const theme = useTheme();
  return (
    <View style={{ borderRadius: theme.radii.lg, backgroundColor: theme.colors.listBox }}>
      <Row view={place} onPress={onPlace} testID="order-where" />
      <View pointerEvents="none" style={styles.rule}>
        <Rule />
      </View>
      <Row view={card} ringed={cardRinged} onPress={onCard} testID="order-tile" />
    </View>
  );
}

interface RowProps {
  view: TileView;
  ringed?: boolean;
  onPress: () => void;
  testID: string;
}

function Row({ view, ringed = false, onPress, testID }: RowProps) {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={view.said}
      accessibilityHint={view.hint}
      testID={testID}
      style={styles.row}
    >
      <ThemedText
        variant="couponLine"
        color={theme.colors.textSecondary}
        numberOfLines={1}
        style={styles.label}
      >
        {view.label}
      </ThemedText>
      <ThemedText variant="orderRowBold" numberOfLines={1}>
        {view.value}
      </ThemedText>
      <TileEnd amount={view.amount} />
      <TileRing shown={ringed} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    height: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.tile.gap,
    paddingLeft: layout.tile.padLeft,
    paddingRight: layout.tile.padRight,
  },
  label: {
    flex: 1,
  },
  rule: {
    position: 'absolute',
    top: ROW,
    left: layout.tile.padLeft,
    right: layout.tile.padRight,
  },
});
