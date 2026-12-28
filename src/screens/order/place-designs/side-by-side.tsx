import { StyleSheet, View } from 'react-native';

import { StackTile } from '../stack-tile';
import { yourOrderLayout as layout } from '../your-order-layout';
import type { StackProps } from './stack-props';

export const SIDE_BY_SIDE_TALLER = layout.halfTile.height - layout.tileHeight;

export function SideBySide({ place, card, cardRinged, onPlace, onCard }: StackProps) {
  return (
    <View style={styles.tiles}>
      <StackTile view={place} onPress={onPlace} testID="order-where" />
      <StackTile view={card} ringed={cardRinged} onPress={onCard} testID="order-tile" />
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: {
    flexDirection: 'row',
    gap: layout.gap,
  },
});
