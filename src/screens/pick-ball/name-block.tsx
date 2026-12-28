import type { ComponentProps } from 'react';
import { StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { TextField } from '@/components/fields/text-field';
import { useNameTyping } from '@/components/fields/use-name-typing';
import { TitleBlock } from '@/components/screen/title-block';
import type { NameProblem } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { nameProblemMessage } from './pick-ball-view';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

interface NameBlockProps {
  top: number;
  name: string;
  onChangeText: (name: string) => void;
  naming: boolean;
  nameError: NameProblem | null;
  shakeCount: number;
  glideStyle: AnimatedStyle;
  liftStyle: AnimatedStyle;
  onLayout: (event: LayoutChangeEvent) => void;
}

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
  const typing = useNameTyping(onChangeText);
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
        <TitleBlock title={words.title} line={words.line} noLoneWord />
        <TextField
          value={name}
          {...typing}
          placeholder={words.placeholder}
          accessibilityLabel={words.title}
          accessibilityHint={words.line}
          autoComplete="given-name"
          textContentType="givenName"
          autoCapitalize="words"
          autoCorrect={false}
          spellCheck={false}
          returnKeyType="done"
          editable={naming}
          error={nameError ? nameProblemMessage(nameError) : null}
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
