import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { useTheme } from '@/theme/theme-provider';

import { Spinner } from './spinner';

const FADE = 120;

interface BusyButtonProps {
  label: string;
  busy: boolean;
  /** For VoiceOver while the spinner shows. */
  busyLabel: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A PrimaryButton with a spinner over its label while `busy`; it then takes no taps. */
export function BusyButton({ label, busy, busyLabel, onPress, style, testID }: BusyButtonProps) {
  const theme = useTheme();
  const { colors, radii } = theme;
  return (
    <View style={style} pointerEvents={busy ? 'none' : 'auto'}>
      <View
        accessibilityElementsHidden={busy}
        importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'}
      >
        <PrimaryButton label={label} onPress={onPress} testID={testID} />
      </View>
      {busy ? (
        <Animated.View
          entering={FadeIn.duration(FADE).reduceMotion(ReduceMotion.Never)}
          exiting={FadeOut.duration(FADE).reduceMotion(ReduceMotion.Never)}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={busyLabel}
          style={[
            StyleSheet.absoluteFill,
            styles.cover,
            { backgroundColor: colors.primaryFill, borderRadius: radii.pill },
          ]}
        >
          <Spinner color={colors.ink} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
