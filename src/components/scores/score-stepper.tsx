import * as Haptics from 'expo-haptics';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View, type AccessibilityActionEvent } from 'react-native';

import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon } from '../icon';

export interface ScoreStepperProps {
  /** What it shows: a count, or null for a dash (no strokes). */
  strokes: number | null;
  /** The number − and + step from (0 for a dash). */
  value: number;
  min: number;
  max: number;
  /** Off: a dash with − and + both faded (a ball still to play the hole). */
  editable: boolean;
  /** The small dot under the count: a fixed score, or one changed and not sent yet. */
  changed: boolean;
  /** One stroke less (−1) or more (+1). */
  onStep: (delta: -1 | 1) => void;
  /** What VoiceOver reads ("Sam, hole 3: 2 strokes"). */
  accessibilityLabel: string;
  /** The player, for the buttons' labels. */
  name: string;
}

/**
 * Fix a score's stepper (the walkthrough's edRow): − the count + in a row, the buttons 44 with a
 * 36 circle, the count (Unbounded 700 16) 30 wide between them, centred on the circles from the
 * font's metrics; a dot under it when changed. − and + fade to 30% at the limits. VoiceOver reads
 * it as one adjustable control: swipe up or down to step.
 */
export const ScoreStepper = memo(function ScoreStepper({
  strokes,
  value,
  min,
  max,
  editable,
  changed,
  onStep,
  accessibilityLabel,
  name,
}: ScoreStepperProps) {
  const theme = useTheme();
  const fix = theme.fix;
  const number = useMemo(() => centredNumberStyle(theme.text.listValue), [theme]);
  const canLess = editable && value > min;
  const canMore = editable && value < max;
  const step = (delta: -1 | 1) => {
    if (delta < 0 ? !canLess : !canMore) return;
    void Haptics.selectionAsync();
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
      <View style={[styles.value, { width: fix.stepperValue, height: fix.stepperButton }]}>
        {strokes === null ? (
          <View
            style={{
              width: fix.dashWidth,
              height: fix.dashHeight,
              borderRadius: fix.dashHeight / 2,
              backgroundColor: theme.colors.text,
            }}
          />
        ) : (
          <Text allowFontScaling={false} style={[number, { color: theme.colors.text }]}>
            {String(strokes)}
          </Text>
        )}
        <View
          pointerEvents="none"
          style={[
            styles.dot,
            {
              top: fix.stepperButton / 2 + fix.dotBelow - fix.dot / 2,
              left: (fix.stepperValue - fix.dot) / 2,
              width: fix.dot,
              height: fix.dot,
              borderRadius: fix.dot / 2,
              backgroundColor: theme.colors.text,
              opacity: changed ? 1 : 0,
            },
          ]}
        />
      </View>
      <StepButton
        icon="plus"
        label={`One stroke more for ${name}`}
        on={canMore}
        onPress={() => step(1)}
      />
    </View>
  );
});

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
  dot: {
    position: 'absolute',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
