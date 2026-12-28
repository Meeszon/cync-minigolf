import { StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useCopy } from '@/copy';
import { CentredGlyph } from '@/components/centred-glyph';
import type { CardBrand } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

interface CardMarkProps {
  brand: CardBrand;
  variant?: 'cardBrand' | 'orderNoteBold';
  color?: string;
}

export function CardMark({ brand, variant = 'cardBrand', color }: CardMarkProps) {
  const copy = useCopy();
  const theme = useTheme();
  if (brand === 'visa') {
    return (
      <CentredGlyph variant={variant} color={color ?? theme.colors.ink} style={styles.visa}>
        {copy.order.card.visaMark}
      </CentredGlyph>
    );
  }
  return (
    <Svg width={18} height={12} viewBox="3 2 18 12">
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
