import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

interface ThemedTextProps extends TextProps {
  variant: TextVariant;
  color?: string;
}

export function ThemedText({ variant, color, style, ...props }: ThemedTextProps) {
  const theme = useTheme();
  return (
    <Text style={[theme.text[variant], { color: color ?? theme.colors.text }, style]} {...props} />
  );
}
