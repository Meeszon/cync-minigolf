import { StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useCopy } from '@/copy';
import { CentredGlyph } from '@/components/centred-glyph';
import type { CardBrand } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

/** The card's brand, for in a white circle. */
export function CardMark({ brand }: { brand: CardBrand }) {
  const copy = useCopy();
  const theme = useTheme();
  if (brand === 'visa') {
    return (
      <CentredGlyph variant="cardBrand" color={theme.colors.ink} style={styles.visa}>
        {copy.order.card.visaMark}
      </CentredGlyph>
    );
  }
  return (
    <Svg width={24} height={16} viewBox="0 0 24 16">
      <Circle cx={9} cy={8} r={6} fill="#EB001B" />
      <Circle cx={15} cy={8} r={6} fill="#F79E1B" fillOpacity={0.9} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  visa: {
    fontStyle: 'italic',
  },
});
