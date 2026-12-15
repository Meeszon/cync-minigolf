import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { RESULTS } from '../results-layout';

export type Step = 0 | 1 | 2;

export function StepTrack({ step, onSegment }: { step: Step; onSegment: (s: Step) => void }) {
  const copy = useCopy();
  const T = RESULTS.track;
  return (
    <View style={[styles.track, { height: T.height, gap: T.gap }]}>
      {([0, 1, 2] as const).map((s) => (
        <Segment
          key={s}
          lit={s <= step}
          label={copy.results.steps[s]}
          current={s === step}
          onPress={() => onSegment(s)}
        />
      ))}
    </View>
  );
}

function Segment({
  lit,
  current,
  label,
  onPress,
}: {
  lit: boolean;
  current: boolean;
  label: string;
  onPress: () => void;
}) {
  const copy = useCopy();
  const theme = useTheme();
  const T = RESULTS.track;
  const on = useSharedValue(lit ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(lit ? 1 : 0, { duration: T.fade }));
  }, [T.fade, lit, on]);
  const fill = useAnimatedStyle(() => ({ opacity: on.get() }));
  const bar = { height: T.bar, borderRadius: T.barRadius };
  return (
    <Pressable
      style={styles.segment}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={current ? copy.results.replayStep(label) : label}
      accessibilityState={{ selected: current }}
    >
      <View style={[bar, { backgroundColor: T.off }]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, bar, { backgroundColor: theme.colors.text }, fill]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
    justifyContent: 'center',
  },
});
