import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { yourOrderLayout as layout } from '../your-order-layout';
import type { TileView } from '../your-order-view';
import { HalvesLine, PlainValue } from './plain-value';
import { StackHalf } from './stack-half';
import type { StackProps } from './stack-props';

const HEIGHT = 56;

export const OPEN_WORDS_TALLER = HEIGHT - layout.tileHeight;

export function OpenWords({ place, card, cardRinged, onPlace, onCard }: StackProps) {
  const theme = useTheme();
  const half = { radius: theme.radii.md, style: styles.half };
  return (
    <View style={styles.halves}>
      <StackHalf {...half} view={place} onPress={onPlace} testID="order-where">
        <Words view={place} />
      </StackHalf>
      <HalvesLine />
      <StackHalf {...half} view={card} ringed={cardRinged} onPress={onCard} testID="order-tile">
        <Words view={card} />
      </StackHalf>
    </View>
  );
}

function Words({ view }: { view: TileView }) {
  const theme = useTheme();
  return (
    <>
      <ThemedText variant="couponLine" color={theme.colors.textSecondary} numberOfLines={1}>
        {view.label}
      </ThemedText>
      <PlainValue view={view} icon={16} opens />
    </>
  );
}

const styles = StyleSheet.create({
  halves: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  half: {
    height: HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
});
