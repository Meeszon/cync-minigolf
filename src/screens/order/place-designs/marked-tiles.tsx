import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { MarkCircle } from '@/components/mark-circle';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { CardMark } from '../card-mark';
import { yourOrderLayout as layout } from '../your-order-layout';
import type { TileView } from '../your-order-view';
import { StackHalf } from './stack-half';
import type { StackProps } from './stack-props';

const HEIGHT = 60;
const CIRCLE = 36;

export const MARKED_TILES_TALLER = HEIGHT - layout.tileHeight;

export function MarkedTiles({ place, card, cardRinged, onPlace, onCard }: StackProps) {
  const theme = useTheme();
  const tile = { radius: theme.radii.lg, style: [styles.tile, fill(theme.colors.stepperFill)] };
  return (
    <View style={styles.tiles}>
      <StackHalf {...tile} view={place} onPress={onPlace} testID="order-where">
        <TileContent view={place} />
      </StackHalf>
      <StackHalf {...tile} view={card} ringed={cardRinged} onPress={onCard} testID="order-tile">
        <TileContent view={card} />
      </StackHalf>
    </View>
  );
}

function TileContent({ view: { label, value, mark, empty } }: { view: TileView }) {
  const { colors } = useTheme();
  return (
    <>
      <MarkCircle size={CIRCLE} dashed={empty}>
        {'brand' in mark ? (
          <CardMark brand={mark.brand} />
        ) : (
          <Icon name={mark.icon} size={18} color={empty ? colors.text : colors.ink} />
        )}
      </MarkCircle>
      <View style={styles.words}>
        <ThemedText variant="couponLine" color={colors.textSecondary} numberOfLines={1}>
          {label}
        </ThemedText>
        <ThemedText variant="orderRowBold" numberOfLines={1}>
          {value}
        </ThemedText>
      </View>
    </>
  );
}

const fill = (backgroundColor: string) => ({ backgroundColor });

const styles = StyleSheet.create({
  tiles: {
    flexDirection: 'row',
    gap: layout.gap,
  },
  tile: {
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 12,
    paddingRight: 4,
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
});
