import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { evenWhenReduced } from '../motion/easing';
import { ThemedText } from '../themed-text';
import { PressableScale } from './pressable-scale';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  /** Not ready yet, but it still takes a tap so the screen can say what is missing. */
  dimmed?: boolean;
  accessibilityHint?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Drawn instead of the label (which VoiceOver still reads), for a label driven from outside. */
  labelContent?: ReactNode;
}

/** A new label cross-fades in place, so it reads as the same button. */
export function PrimaryButton({
  label,
  onPress,
  dimmed = false,
  accessibilityHint,
  height,
  style,
  testID,
  labelContent,
}: PrimaryButtonProps) {
  const theme = useTheme();
  const { labelSwap } = theme.motion;
  const opacity = useSharedValue(dimmed ? theme.fade.dimmed : 1);

  useEffect(() => {
    opacity.set(
      withTiming(dimmed ? theme.fade.dimmed : 1, {
        ...evenWhenReduced,
        duration: 300,
        easing: Easing.ease,
      }),
    );
  }, [dimmed, opacity, theme.fade.dimmed]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View style={[style, fadeStyle]}>
      <PressableScale
        press="pill"
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: dimmed }}
        onPress={onPress}
        testID={testID}
        style={[
          styles.button,
          {
            height: height ?? theme.layout.buttonHeight,
            borderRadius: theme.radii.pill,
            backgroundColor: theme.colors.primaryFill,
            boxShadow: theme.buttonShadow,
          },
        ]}
      >
        <View style={[styles.labelBox, { height: theme.text.button.lineHeight }]}>
          {labelContent ?? (
            <LayoutAnimationConfig skipEntering>
              <Animated.View
                key={label}
                style={styles.label}
                entering={FadeIn.duration(labelSwap.in)
                  .delay(labelSwap.gap)
                  .reduceMotion(ReduceMotion.Never)}
                exiting={FadeOut.duration(labelSwap.out).reduceMotion(ReduceMotion.Never)}
              >
                <ThemedText variant="button" color={theme.colors.ink} numberOfLines={1}>
                  {label}
                </ThemedText>
              </Animated.View>
            </LayoutAnimationConfig>
          )}
        </View>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelBox: {
    alignSelf: 'stretch',
  },
  label: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
