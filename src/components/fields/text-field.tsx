import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { useShake } from '../motion';
import { ThemedText } from '../themed-text';
import { useFieldFocus } from './use-field-focus';

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  /** Shown under the field, which takes a full ring instead of the focus layer; null for none. */
  error?: string | null;
  /** Goes up by one each time the field should shake. */
  shakeCount?: number;
  style?: StyleProp<ViewStyle>;
}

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
  const hasError = error !== null;
  const { focused, layer: focusLayer } = useFieldFocus(!hasError);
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
