import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { TextButton } from './buttons/text-button';
import { ThemedText } from './themed-text';

interface LoadFailedProps {
  message: string;
  retryLabel: string;
  onRetry: () => void;
  style?: StyleProp<ViewStyle>;
}

/** In place of something that did not load: a quiet line and a way to try again. */
export function LoadFailed({ message, retryLabel, onRetry, style }: LoadFailedProps) {
  const theme = useTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(theme.motion.toast.in).reduceMotion(ReduceMotion.Never)}
      style={[
        styles.box,
        { gap: theme.spacing.xs, paddingHorizontal: theme.layout.screenInset },
        style,
      ]}
    >
      <ThemedText
        variant="body"
        color={theme.colors.textSecondary}
        accessibilityLiveRegion="polite"
        style={styles.centre}
      >
        {message}
      </ThemedText>
      <TextButton label={retryLabel} onPress={onRetry} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centre: {
    textAlign: 'center',
  },
});
