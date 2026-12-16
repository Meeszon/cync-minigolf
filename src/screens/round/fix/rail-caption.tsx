import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedReaction,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useCopy } from '@/copy';
import { layoutMove } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { motion } from '@/theme/motion';
import { useTheme } from '@/theme/theme-provider';

import type { FixCaption, FixCard } from './fix-view';

export function RailCaption({
  cards,
  landed,
  index,
  near,
  gap,
}: {
  cards: readonly FixCard[];
  landed: FixCaption;
  index: number;
  near: SharedValue<number>;
  gap: number;
}) {
  const theme = useTheme();
  const copy = useCopy();
  const { rail } = theme.fix;
  const reduceMotion = useReducedMotion();
  const color = theme.colors.textSecondary;
  const [live, setLive] = useState(index);
  useAnimatedReaction(
    () => near.get(),
    (i, was) => {
      if (was !== null && i !== was) scheduleOnRN(setLive, i);
    },
  );
  const caption = cards[live]?.caption ?? landed;

  const { caption: inMs, captionOut: outMs, captionDrift } = theme.motion.holePicker;
  const drift = reduceMotion ? 0 : captionDrift;
  const [entering, exiting] = useMemo(
    () => [
      layoutMove(
        { opacity: 0, y: drift },
        { opacity: 1, y: 0 },
        { duration: inMs, curve: motion.easing.out },
      ),
      layoutMove(
        { opacity: 1, y: 0 },
        { opacity: 0, y: -drift },
        { duration: outMs, curve: motion.cssEaseOut },
      ),
    ],
    [inMs, outMs, drift],
  );

  const line = (
    <ThemedText variant="intro" color={color} style={styles.centreText}>
      {caption === 'swipeBack' ? (
        <>
          <Text style={theme.text.introBold}>{copy.round.fix.swipeBack.lead}</Text>
          {` ${copy.round.fix.swipeBack.rest}`}
        </>
      ) : (
        copy.round.fix.useSteppers
      )}
    </ThemedText>
  );

  return (
    <LayoutAnimationConfig skipEntering>
      <View
        accessibilityLiveRegion="polite"
        pointerEvents="none"
        style={[
          styles.caption,
          { marginTop: gap, minHeight: rail.captionHeight, paddingHorizontal: rail.captionInset },
        ]}
      >
        <Animated.View key={caption} entering={entering} exiting={exiting}>
          {line}
        </Animated.View>
      </View>
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create({
  caption: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centreText: {
    textAlign: 'center',
  },
});
