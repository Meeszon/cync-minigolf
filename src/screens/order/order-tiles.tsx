import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { FitLine } from '@/components/fit-line';
import { Icon } from '@/components/icon';
import { MarkCircle } from '@/components/mark-circle';
import { usePickedFade } from '@/components/sheet/choice-row';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { CardMark } from './card-mark';
import { yourOrderLayout } from './your-order-layout';
import type { TileView } from './your-order-view';

const layout = yourOrderLayout.tile;

interface OrderTilesProps {
  place: TileView;
  card: TileView;
  cardRinged: boolean;
  onPlace: () => void;
  onCard: () => void;
}

export function OrderTiles({ place, card, cardRinged, onPlace, onCard }: OrderTilesProps) {
  return (
    <View style={styles.tiles}>
      <Tile view={place} onPress={onPlace} testID="order-where" />
      <Tile view={card} ringed={cardRinged} onPress={onCard} testID="order-tile" />
    </View>
  );
}

interface TileProps {
  view: TileView;
  ringed?: boolean;
  onPress: () => void;
  testID: string;
}

function Tile({ view, ringed = false, onPress, testID }: TileProps) {
  const { colors, radii } = useTheme();
  const ring = usePickedFade(ringed);
  const { label, value, mark, empty, said, hint } = view;
  const shape = { borderRadius: radii.lg };
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={said}
      accessibilityHint={hint}
      testID={testID}
      style={[styles.tile, shape, { backgroundColor: colors.stepperFill }]}
    >
      <MarkCircle size={layout.circle} dashed={empty}>
        {'brand' in mark ? (
          <CardMark brand={mark.brand} />
        ) : (
          <Icon name={mark.icon} size={layout.icon} color={empty ? colors.text : colors.ink} />
        )}
      </MarkCircle>
      <View style={styles.words}>
        <FitLine>
          <ThemedText variant="couponLine" color={colors.textSecondary} numberOfLines={1}>
            {label}
          </ThemedText>
        </FitLine>
        <FitLine>
          <ThemedText variant="orderRowBold" numberOfLines={1}>
            {value}
          </ThemedText>
        </FitLine>
      </View>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          shape,
          { boxShadow: `inset 0 0 0 2px ${colors.fieldRingActive}` },
          ring,
        ]}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tiles: {
    flexDirection: 'row',
    gap: layout.between,
  },
  tile: {
    flex: 1,
    minWidth: 0,
    height: layout.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.gap,
    paddingLeft: layout.padLeft,
    paddingRight: layout.padRight,
  },
  words: {
    flex: 1,
    minWidth: 0,
    gap: layout.lineGap,
  },
});
