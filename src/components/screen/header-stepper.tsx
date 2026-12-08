import { StyleSheet } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon } from '../icon';
import { FadeSwapView } from '../motion';
import { ThemedText } from '../themed-text';

export interface HeaderStepper {
  shown: boolean;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  previousLabel: string;
  nextLabel: string;
}

/** An unseen copy of the title sits between the arrows, so they keep their distance at any width. */
export function Stepper({ stepper, title }: { stepper: HeaderStepper; title: string }) {
  const theme = useTheme();
  const fix = theme.fix;
  return (
    <FadeSwapView
      shown={stepper.shown}
      late
      pointerEvents="box-none"
      style={[styles.stepper, { gap: fix.stepGap }]}
    >
      <StepArrow
        icon="chevronLeft"
        label={stepper.previousLabel}
        on={stepper.canPrevious}
        onPress={stepper.onPrevious}
      />
      <ThemedText
        variant="header"
        numberOfLines={1}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.ghost, { minWidth: fix.stepTitleMin }]}
      >
        {title}
      </ThemedText>
      <StepArrow
        icon="chevronRight"
        label={stepper.nextLabel}
        on={stepper.canNext}
        onPress={stepper.onNext}
      />
    </FadeSwapView>
  );
}

function StepArrow({
  icon,
  label,
  on,
  onPress,
}: {
  icon: 'chevronLeft' | 'chevronRight';
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const fix = theme.fix;
  return (
    <PressableScale
      press="round"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !on }}
      disabled={!on}
      onPress={onPress}
      style={[
        styles.arrow,
        {
          width: fix.stepButton,
          height: theme.layout.iconButtonSize,
          opacity: on ? 1 : fix.disabled,
        },
      ]}
    >
      <Icon name={icon} size={fix.stepIcon} color={theme.colors.text} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  stepper: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: {
    opacity: 0,
    textAlign: 'center',
  },
  arrow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
