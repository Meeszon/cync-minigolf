import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { useShake } from '../motion';
import { ThemedText } from '../themed-text';

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  /**
   * What is wrong (e.g. "Type your name to go on."): the field takes the full white ring and the
   * line shows under it. Null or absent: no error.
   */
  error?: string | null;
  /** Goes up by one each time the field should shake (as the Join code boxes do). */
  shakeCount?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * A text field on the ground: 64 px, radius 20, the field fill; focused, the fill darkens and a
 * thin white ring shows inside the edge. With an error, a full white ring (as the code box being
 * typed in) and a short line under the field, and it shakes. Typed text is Lexend 600, 20 (per
 * venue).
 */
export function TextField({
  style,
  onFocus,
  onBlur,
  error = null,
  shakeCount = 0,
  testID,
  ...props
}: TextFieldProps) {
  const theme = useTheme();
  const shake = useShake(shakeCount);
  // Focus shows as a layer over the fill, switched on the UI thread: focusing the field (as the
  // keyboard comes up or goes away) re-renders nothing and changes no layout.
  const focused = useSharedValue(0);
  const hasError = error !== null;
  const focusLayer = useAnimatedStyle(() => ({ opacity: hasError ? 0 : focused.get() }));
  const shape = { borderRadius: theme.radii.lg };
  return (
    <View style={style}>
      <Animated.View
        style={[
          styles.field,
          shape,
          {
            height: theme.layout.fieldHeight,
            paddingHorizontal: theme.spacing.lg,
            backgroundColor: hasError ? theme.colors.fieldFocused : theme.colors.field,
            boxShadow: hasError ? `inset 0 0 0 2px ${theme.colors.fieldRingActive}` : undefined,
          },
          shake,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          testID={testID ? `${testID}-focus` : undefined}
          style={[
            StyleSheet.absoluteFill,
            shape,
            {
              backgroundColor: theme.colors.fieldFocused,
              boxShadow: `inset 0 0 0 1.5px ${theme.colors.fieldRingFocused}`,
            },
            focusLayer,
          ]}
        />
        <TextInput
          {...props}
          testID={testID}
          accessibilityHint={error ?? props.accessibilityHint}
          onFocus={(event) => {
            focused.set(1);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            focused.set(0);
            onBlur?.(event);
          }}
          placeholderTextColor={theme.colors.placeholder}
          selectionColor={theme.colors.text}
          style={[theme.text.field, styles.input, { color: theme.colors.text }]}
        />
      </Animated.View>
      {/* The line keeps its room, so nothing under the field moves when it shows. */}
      <ThemedText
        variant="status"
        color={theme.colors.textSecondary}
        accessibilityLiveRegion="polite"
        style={[styles.error, { marginTop: theme.spacing.xs, opacity: error ? 1 : 0 }]}
      >
        {error ?? ' '}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    // The line height would push the text off centre in a single-line input.
    lineHeight: undefined,
  },
  error: {
    textAlign: 'center',
  },
});
