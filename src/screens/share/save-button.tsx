import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  LayoutAnimationConfig,
  ReduceMotion,
  withTiming,
  type EntryAnimationsValues,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced } from '@/components/motion';
import { motion } from '@/theme/motion';
import { useTheme } from '@/theme/theme-provider';

import { ShareGlyph } from './share-icons';
import { SHARE } from './share-layout';

function popIn(reduceMotion: boolean) {
  const easing = bezier(motion.easing.out);
  const duration = reduceMotion ? 0 : SHARE.saved.popIn;
  return (_values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ scale: 0.5 }] },
      animations: {
        opacity: withTiming(1, { ...evenWhenReduced, duration, easing }),
        transform: [{ scale: withTiming(1, { ...evenWhenReduced, duration, easing }) }],
      },
    };
  };
}

/** The header's Save to Photos; a tick shows for a moment once saved. */
export function SaveButton({
  saved,
  disabled,
  reduceMotion,
  onPress,
}: {
  saved: boolean;
  disabled: boolean;
  reduceMotion: boolean;
  onPress: () => void;
}) {
  const copy = useCopy();
  const theme = useTheme();
  const size = theme.layout.iconButtonSize;
  return (
    <PressableScale
      press="round"
      accessibilityRole="button"
      accessibilityLabel={saved ? copy.share.saved : copy.share.save}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={[
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: theme.radii.pill,
          borderColor: theme.colors.buttonEdge,
          backgroundColor: theme.colors.buttonFill,
        },
      ]}
    >
      <View style={{ opacity: disabled ? 0.4 : 1 }}>
        <LayoutAnimationConfig skipEntering>
          {saved ? (
            <Animated.View key="saved" entering={popIn(reduceMotion)}>
              <Icon name="check" size={20} color={theme.colors.text} />
            </Animated.View>
          ) : (
            <Animated.View
              key="save"
              entering={FadeIn.duration(SHARE.saved.fadeBack).reduceMotion(ReduceMotion.System)}
            >
              <ShareGlyph name="download" size={20} color={theme.colors.text} />
            </Animated.View>
          )}
        </LayoutAnimationConfig>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
