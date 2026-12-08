import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { useFieldFocus } from '@/components/fields/use-field-focus';
import { useTheme } from '@/theme/theme-provider';

import { orderSheetLayout as layout } from './order-sheets-layout';

interface CardFieldProps extends Omit<TextInputProps, 'style' | 'onFocus' | 'onBlur'> {
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export function CardField({ ref, ...props }: CardFieldProps) {
  const theme = useTheme();
  const { focused, layer } = useFieldFocus();
  const shape = { borderRadius: theme.radii.md };
  return (
    <View style={[styles.field, shape, { backgroundColor: theme.colors.field }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          shape,
          { boxShadow: `inset 0 0 0 2px ${theme.colors.fieldRingActive}` },
          layer,
        ]}
      />
      <TextInput
        {...props}
        ref={ref}
        keyboardType="number-pad"
        onFocus={() => focused.set(1)}
        onBlur={() => focused.set(0)}
        placeholderTextColor={theme.colors.placeholder}
        selectionColor={theme.colors.text}
        style={[theme.text.body, styles.input, { color: theme.colors.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    height: layout.fieldHeight,
  },
  input: {
    height: '100%',
    paddingVertical: 0,
    paddingHorizontal: 16,
    fontVariant: ['tabular-nums'],
    // The line height would push the text off centre in a single-line input.
    lineHeight: undefined,
  },
});
