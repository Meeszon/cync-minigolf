import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { usePickedFade } from '@/components/sheet/choice-row';
import { yourOrderLayout as layout } from './your-order-layout';
import type { TileView } from './your-order-view';

interface StackTileProps {
  view: TileView;
  ringed?: boolean;
  onPress: () => void;
  testID: string;
}

export function StackTile({ view, ringed = false, onPress, testID }: StackTileProps) {
  const theme = useTheme();
  const shape = { borderRadius: theme.radii.lg };
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={view.said}
      accessibilityHint={view.hint}
      testID={testID}
      style={[styles.tile, shape, { backgroundColor: theme.colors.listBox }]}
    >
      <View style={styles.top}>
        <ThemedText
          variant="couponLine"
          color={theme.colors.textSecondary}
          numberOfLines={1}
          style={styles.label}
        >
          {view.label}
        </ThemedText>
        <TileEnd amount={null} />
      </View>
      <View>
        <ThemedText variant="orderRowBold" numberOfLines={view.amount ? 1 : 2}>
          {view.value}
        </ThemedText>
        {view.amount ? <TileEnd amount={view.amount} /> : null}
      </View>
      <TileRing shown={ringed} />
    </PressableScale>
  );
}

export function TileEnd({ amount }: { amount: string | null }) {
  const theme = useTheme();
  return amount ? (
    <ThemedText variant="orderCount">{amount}</ThemedText>
  ) : (
    <Icon name="chevronRight" size={16} color={theme.colors.text} />
  );
}

export function TileRing({ shown }: { shown: boolean }) {
  const theme = useTheme();
  const ring = usePickedFade(shown);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: theme.radii.lg,
          boxShadow: `inset 0 0 0 2px ${theme.colors.fieldRingActive}`,
        },
        ring,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    height: layout.halfTile.height,
    justifyContent: 'space-between',
    paddingVertical: layout.halfTile.padY,
    paddingLeft: layout.halfTile.padLeft,
    paddingRight: layout.halfTile.padRight,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    flex: 1,
  },
});
