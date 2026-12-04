import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { ThemedText } from '../themed-text';

interface TitleBlockProps {
  title: string;
  /** The line under it (16/22, 85% white). */
  line?: string;
  style?: StyleProp<ViewStyle>;
}

/** A screen's heading (32/36) with an optional line under it, centred, 12 px apart. */
export function TitleBlock({ title, line, style }: TitleBlockProps) {
  const theme = useTheme();
  return (
    <View style={[styles.block, { gap: theme.spacing.sm }, style]}>
      <ThemedText variant="title" accessibilityRole="header" style={styles.centre}>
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
