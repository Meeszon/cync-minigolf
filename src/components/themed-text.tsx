import { Platform, Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import { maxFontScale, type TextVariant } from '@/theme/typography';

interface ThemedTextProps extends TextProps {
  variant: TextVariant;
  color?: string;
  noLoneWord?: boolean;
}

export function ThemedText({
  variant,
  color,
  noLoneWord = false,
  style,
  ...props
}: ThemedTextProps) {
  const theme = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={maxFontScale}
      lineBreakStrategyIOS={noLoneWord ? 'push-out' : undefined}
      style={[
        theme.text[variant],
        { color: color ?? theme.colors.text },
        noLoneWord && webBalance,
        style,
      ]}
      {...props}
    />
  );
}

const webBalance = Platform.OS === 'web' ? ({ textWrap: 'balance' } as TextStyle) : null;
