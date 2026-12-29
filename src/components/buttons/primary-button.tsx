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
import { maxFontScale, textVariants } from '@/theme/typography';

import { evenWhenReduced } from '../motion/easing';
import { LeaveView } from '../motion/leave-view';
import { ThemedText } from '../themed-text';
import { PressableScale } from './pressable-scale';

const LABEL_HEIGHT = 2 * Math.ceil((textVariants.button.lineHeight * maxFontScale) / 2);

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  dimmed?: boolean;
  accessibilityHint?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  labelContent?: ReactNode;
}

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
        aria-disabled={dimmed}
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
        <View style={[styles.labelBox, { height: LABEL_HEIGHT }]}>
          {labelContent ?? (
            <LayoutAnimationConfig skipEntering>
              <LeaveView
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
              </LeaveView>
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
