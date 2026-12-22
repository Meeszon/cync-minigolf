import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

import { ThemedText } from '../themed-text';

interface TitleBlockProps {
  title: string;
  line?: string;
  titleVariant?: Extract<TextVariant, 'title' | 'titleSmall'>;
  noLoneWord?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function TitleBlock({
  title,
  line,
  titleVariant = 'title',
  noLoneWord = false,
  style,
}: TitleBlockProps) {
  const theme = useTheme();
  return (
    <View style={[styles.block, { gap: theme.spacing.sm }, style]}>
      <ThemedText
        variant={titleVariant}
        accessibilityRole="header"
        lineBreakStrategyIOS={noLoneWord ? 'push-out' : undefined}
        style={[styles.centre, noLoneWord && webBalance]}
      >
        {title}
      </ThemedText>
      {line ? (
        <ThemedText
          variant="body"
          color={theme.colors.textSecondary}
          style={[styles.centre, styles.line]}
        >
          {line}
        </ThemedText>
      ) : null}
    </View>
  );
}

const webBalance = Platform.OS === 'web' ? ({ textWrap: 'balance' } as TextStyle) : null;

const styles = StyleSheet.create({
  block: {
    alignItems: 'center',
  },
  centre: {
    textAlign: 'center',
  },
  line: {
    maxWidth: 320,
  },
});
