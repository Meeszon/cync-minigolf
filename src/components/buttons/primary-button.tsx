import { useEffect } from 'react';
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
  /**
   * Not ready yet (no ball picked, no name typed): the button shows at 45%. It still takes a tap,
   * so the screen can say what is missing.
   */
  dimmed?: boolean;
  accessibilityHint?: string;
  /** Its height: 56, or 60 for Hole in one's Order your drink. */
  height?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * The white pill at the bottom of a screen: 56 px, the venue ink label (18/22), a soft drop
 * shadow. Shrinks to .97 under the finger. A new label swaps in place: the old one fades
 * (100 ms) and the new one fades in (160 ms from 80 ms), so it reads as the same button.
 */
export function PrimaryButton({
  label,
  onPress,
  dimmed = false,
  accessibilityHint,
  height,
  style,
  testID,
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
