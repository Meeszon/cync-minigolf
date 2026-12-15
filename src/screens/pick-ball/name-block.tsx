import type { ComponentProps } from 'react';
import { StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { TextField } from '@/components/fields/text-field';
import { TitleBlock } from '@/components/screen/title-block';
import { NAME_MAX_LENGTH } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

interface NameBlockProps {
  top: number;
  name: string;
  onChangeText: (name: string) => void;
  naming: boolean;
  nameError: boolean;
  shakeCount: number;
  /** The glide in and out. */
  glideStyle: AnimatedStyle;
  /** The keyboard's lift. */
  liftStyle: AnimatedStyle;
  onLayout: (event: LayoutChangeEvent) => void;
}

/** Your name: its heading and the name field. */
export function NameBlock({
  top,
  name,
  onChangeText,
  naming,
  nameError,
  shakeCount,
  glideStyle,
  liftStyle,
  onLayout,
}: NameBlockProps) {
  const copy = useCopy();
  const theme = useTheme();
  const words = copy.pickBall.name;
  return (
    // Two views: two animated styles setting the same transform on one view fight.
    <Animated.View
      pointerEvents={naming ? 'box-none' : 'none'}
      accessibilityElementsHidden={!naming}
      importantForAccessibility={naming ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.absolute,
        { top, left: theme.layout.screenInset, right: theme.layout.screenInset },
        liftStyle,
      ]}
      onLayout={onLayout}
    >
      <Animated.View pointerEvents="box-none" style={glideStyle}>
        <TitleBlock title={words.title} line={words.line} />
        <TextField
          value={name}
          onChangeText={onChangeText}
          placeholder={words.placeholder}
          accessibilityLabel={words.title}
          accessibilityHint={words.line}
          autoComplete="given-name"
          textContentType="givenName"
          autoCapitalize="words"
          autoCorrect={false}
          spellCheck={false}
          maxLength={NAME_MAX_LENGTH}
          returnKeyType="done"
          editable={naming}
          error={nameError ? copy.pickBall.noName : null}
          testID="name-field"
          shakeCount={shakeCount}
          style={{ marginTop: theme.spacing.xxl }}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
