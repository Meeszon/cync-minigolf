import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { CardMark } from '../card-mark';
import type { TileView } from '../your-order-view';

interface PlainValueProps {
  view: TileView;
  icon: number;
  opens?: boolean;
}

export function PlainValue({ view: { value, mark }, icon, opens = false }: PlainValueProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { gap: opens ? 6 : 8 }]}>
      {'brand' in mark ? (
        <CardMark brand={mark.brand} variant="orderNoteBold" color={colors.text} />
      ) : (
        <Icon name={mark.icon} size={icon} color={colors.text} />
      )}
      <ThemedText variant="orderRowBold" numberOfLines={1}>
        {value}
      </ThemedText>
      {opens ? <Icon name="chevronDown" size={14} color={colors.textSecondary} /> : null}
    </View>
  );
}

export function HalvesLine() {
  const { colors } = useTheme();
  return <View style={[styles.line, { backgroundColor: colors.fieldRing }]} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    width: 1,
    height: 24,
  },
});
