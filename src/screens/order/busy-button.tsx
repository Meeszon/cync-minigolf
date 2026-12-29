import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { useTheme } from '@/theme/theme-provider';

import { Spinner } from './spinner';

const FADE = 120;

interface BusyButtonProps {
  label: string;
  busy: boolean;
  busyLabel: string;
  onPress: () => void;
  dimmed?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function BusyButton({ label, busy, busyLabel, style, ...button }: BusyButtonProps) {
  const theme = useTheme();
  const { colors, radii } = theme;
  return (
    <View style={style} pointerEvents={busy ? 'none' : 'auto'}>
      <View
        accessibilityElementsHidden={busy}
        importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'}
      >
        <PrimaryButton label={label} {...button} />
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
