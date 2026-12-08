import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { orderSheetLayout as layout } from './order-sheets-layout';

interface ChoiceRowProps {
  mark: ReactNode;
  title: string;
  line?: string;
  height: number;
  /** Leave out for a row that is no choice. */
  selected?: boolean;
  /** An empty spot instead of a white circle. */
  dashed?: boolean;
  /** Leave out for a row that only tells. */
  onPress?: () => void;
  testID?: string;
}

/** A row in a sheet's list: a circle, one or two lines, and a tick for the one picked. */
export function ChoiceRow({
  mark,
  title,
  line,
  height,
  selected,
  dashed = false,
  onPress,
  testID,
}: ChoiceRowProps) {
  const theme = useTheme();
  const choice = selected !== undefined;
  const fill = dashed ? styles.dashed : { backgroundColor: theme.colors.primaryFill };
  return (
    <PressableScale
      press="none"
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={choice ? 'radio' : onPress ? 'button' : 'text'}
      accessibilityState={choice ? { checked: selected } : undefined}
      accessibilityLabel={line ? `${title}, ${line}` : title}
      testID={testID}
      style={[styles.row, { height }]}
    >
      <View style={[styles.circle, fill]}>{mark}</View>
      <View style={styles.text}>
        <ThemedText variant="orderRowBold" numberOfLines={1}>
          {title}
        </ThemedText>
        {line ? (
          <ThemedText variant="couponLine" color={theme.colors.textSecondary} numberOfLines={1}>
            {line}
          </ThemedText>
        ) : null}
      </View>
      {choice ? <Tick shown={selected} /> : null}
    </PressableScale>
  );
}

function Tick({ shown }: { shown: boolean }) {
  const theme = useTheme();
  const fade = usePickedFade(shown);
  return (
    <View style={styles.ring}>
      <Animated.View style={[styles.ticked, { backgroundColor: theme.colors.primaryFill }, fade]}>
        <Icon name="check" size={layout.tickIcon} color={theme.colors.ink} />
      </Animated.View>
    </View>
  );
}

/** Fades in what marks the picked one. */
export function usePickedFade(picked: boolean) {
  const opacity = useSharedValue(picked ? 1 : 0);
  useEffect(() => {
    opacity.set(withTiming(picked ? 1 : 0, { ...evenWhenReduced, duration: layout.tickFade }));
  }, [opacity, picked]);
  return useAnimatedStyle(() => ({ opacity: opacity.get() }));
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.choiceGap,
    paddingLeft: layout.choicePadLeft,
    paddingRight: layout.choicePadRight,
  },
  circle: {
    width: layout.circle,
    height: layout.circle,
    borderRadius: layout.circle / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashed: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.6)',
  },
  text: {
    flex: 1,
  },
  ring: {
    width: layout.tick,
    height: layout.tick,
    borderRadius: layout.tick / 2,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  ticked: {
    position: 'absolute',
    top: -2,
    left: -2,
    width: layout.tick,
    height: layout.tick,
    borderRadius: layout.tick / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
