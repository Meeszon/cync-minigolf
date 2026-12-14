import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View, type AccessibilityActionEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon } from '../icon';
import { bezier, evenWhenReduced } from '../motion/easing';
import { haptics } from '../motion/haptics';

interface ScoreStepperProps {
  /** Null shows a dash. */
  strokes: number | null;
  /** What − and + step from (0 for a dash). */
  value: number;
  min: number;
  max: number;
  editable: boolean;
  onStep: (delta: -1 | 1) => void;
  accessibilityLabel: string;
  name: string;
}

/** VoiceOver reads it as one adjustable control: swipe up or down to step. */
export const ScoreStepper = memo(function ScoreStepper({
  strokes,
  value,
  min,
  max,
  editable,
  onStep,
  accessibilityLabel,
  name,
}: ScoreStepperProps) {
  const theme = useTheme();
  const fix = theme.fix;
  const reduceMotion = useReducedMotion();
  const number = useMemo(() => centredNumberStyle(theme.text.listValue), [theme]);
  const canLess = editable && value > min;
  const canMore = editable && value < max;

  // The count pops when this phone changes it, not when the hole or the game does.
  const popNext = useRef(false);
  const popY = useSharedValue(0);
  const popOpacity = useSharedValue(1);
  useLayoutEffect(() => {
    if (!popNext.current) return;
    popNext.current = false;
    const { count } = theme.motion.holePicker;
    const curve = {
      ...evenWhenReduced,
      duration: count.duration,
      easing: bezier(theme.motion.easing.out),
    };
    popOpacity.set(count.opacity);
    popOpacity.set(withTiming(1, curve));
    popY.set(reduceMotion ? 0 : count.from);
    popY.set(withTiming(0, curve));
  }, [popOpacity, popY, reduceMotion, strokes, theme.motion]);
  const pop = useAnimatedStyle(() => ({
    opacity: popOpacity.get(),
    transform: [{ translateY: popY.get() }],
  }));

  const step = (delta: -1 | 1) => {
    if (delta < 0 ? !canLess : !canMore) return;
    haptics.tick();
    popNext.current = true;
    onStep(delta);
  };
  const onAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'increment') step(1);
    if (event.nativeEvent.actionName === 'decrement') step(-1);
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !editable }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={onAction}
      style={styles.row}
    >
      <StepButton
        icon="minus"
        label={`One stroke less for ${name}`}
        on={canLess}
        onPress={() => step(-1)}
      />
      <Animated.View
        style={[styles.value, { width: fix.stepperValue, height: fix.stepperButton }, pop]}
      >
        {strokes === null ? (
          <Dash width={fix.dashWidth} height={fix.dashHeight} color={theme.colors.text} />
        ) : (
          <Text allowFontScaling={false} style={[number, { color: theme.colors.text }]}>
            {String(strokes)}
          </Text>
        )}
      </Animated.View>
      <StepButton
        icon="plus"
        label={`One stroke more for ${name}`}
        on={canMore}
        onPress={() => step(1)}
      />
    </View>
  );
});

/** Drawn: no font has a dash on centre. */
function Dash({ width, height, color }: { width: number; height: number; color: string }) {
  return <View style={{ width, height, borderRadius: height / 2, backgroundColor: color }} />;
}

function StepButton({
  icon,
  label,
  on,
  onPress,
}: {
  icon: 'minus' | 'plus';
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const fix = theme.fix;
  return (
    <PressableScale
      press="round"
      accessibilityLabel={label}
      disabled={!on}
      onPress={onPress}
      style={[
        styles.button,
        { width: fix.stepperButton, height: fix.stepperButton, opacity: on ? 1 : fix.disabled },
      ]}
    >
      <View
        style={[
          styles.button,
          {
            width: fix.stepperCircle,
            height: fix.stepperCircle,
            borderRadius: fix.stepperCircle / 2,
            backgroundColor: theme.colors.stepperFill,
          },
        ]}
      >
        <Icon name={icon} size={fix.stepperIcon} color={theme.colors.text} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  value: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
