import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon } from '../icon';
import {
  bezier,
  evenWhenReduced,
  FadeSwapView,
  glideInY,
  glideOutY,
  GlideView,
  useFadeSwap,
  useGlideSwap,
  type GlideDirection,
} from '../motion';
import { ThemedText } from '../themed-text';

interface ScreenHeaderProps {
  left?: ReactNode;
  title: string;
  /** Which way a changed title glides in place. */
  titleDir?: GlideDirection;
  /** A title with the same key changes without the swap. Defaults to the title itself. */
  titleKey?: string;
  /** The title is a switch: a chevron shows beside it and it takes a tap. */
  chevron?: boolean;
  /** The switch's other title; `showAlt` swaps them in place and turns the chevron over. */
  altTitle?: string;
  showAlt?: boolean;
  onTitlePress?: () => void;
  titleAccessibilityLabel?: string;
  /** ‹ and › either side of the title; the title takes no tap meanwhile. */
  stepper?: HeaderStepper;
  right?: ReactNode;
}

export interface HeaderStepper {
  shown: boolean;
  /** Read when `shown` changes: swap without motion. */
  instant?: boolean;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  previousLabel: string;
  nextLabel: string;
}

/** Keeps a missing side button's space, so the title stays centred. */
function Slot({ children }: { children?: ReactNode }) {
  const { layout } = useTheme();
  return <View style={{ width: layout.iconButtonSize }}>{children}</View>;
}

export function ScreenHeader({
  left,
  title,
  titleDir = 1,
  titleKey,
  chevron = false,
  altTitle,
  showAlt = false,
  onTitlePress,
  titleAccessibilityLabel,
  stepper,
  right,
}: ScreenHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const titleHeight = theme.layout.iconButtonSize;
  const titleText = (
    <>
      {altTitle !== undefined ? (
        <TitlePair title={title} altTitle={altTitle} showAlt={showAlt} />
      ) : (
        <ThemedText variant="header" numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
      )}
      {chevron ? (
        <Chevron
          over={altTitle !== undefined && showAlt}
          hidden={stepper?.shown ?? false}
          instant={stepper?.instant ?? false}
        />
      ) : null}
    </>
  );
  const stepping = stepper?.shown ?? false;
  return (
    <View
      style={[
        styles.header,
        {
          top: insets.top + theme.layout.headerOffset,
          left: theme.layout.screenInset,
          right: theme.layout.screenInset,
          height: theme.layout.iconButtonSize,
        },
      ]}
    >
      <Slot>{left}</Slot>
      <GlideView k={theme.motion.glide.title} style={styles.titleBox}>
        <LayoutAnimationConfig skipEntering>
          <Animated.View
            key={titleKey ?? title}
            style={styles.titleSlot}
            entering={glideInY(titleDir, theme.motion.glide.title, reduceMotion)}
            exiting={glideOutY(titleDir, theme.motion.glide.title, reduceMotion)}
          >
            {onTitlePress ? (
              <Pressable
                onPress={onTitlePress}
                disabled={stepping}
                accessibilityRole={stepping ? 'header' : 'button'}
                accessibilityLabel={stepping ? title : (titleAccessibilityLabel ?? title)}
                style={[styles.titleButton, styles.switchPad, { height: titleHeight }]}
              >
                {titleText}
              </Pressable>
            ) : (
              <View
                accessible
                accessibilityRole="header"
                accessibilityLabel={title}
                style={[styles.titleButton, chevron && styles.switchPad, { height: titleHeight }]}
              >
                {titleText}
              </View>
            )}
          </Animated.View>
        </LayoutAnimationConfig>
        {stepper ? <Stepper stepper={stepper} title={title} /> : null}
      </GlideView>
      <Slot>{right}</Slot>
    </View>
  );
}

/** As wide as the wider title (measured), so the chevron keeps its place for either. */
function TitlePair({
  title,
  altTitle,
  showAlt,
}: {
  title: string;
  altTitle: string;
  showAlt: boolean;
}) {
  const theme = useTheme();
  const dir: GlideDirection = showAlt ? 1 : -1;
  const k = theme.motion.glide.title;
  const main = useGlideSwap(!showAlt, dir, { k });
  const alt = useGlideSwap(showAlt, dir, { k });
  const [widths, setWidths] = useState({ main: 0, alt: 0 });
  const measure = (key: 'main' | 'alt') => (w: number) =>
    setWidths((was) => (Math.abs(was[key] - w) < 0.5 ? was : { ...was, [key]: w }));
  return (
    <View style={[styles.pair, { minWidth: Math.max(widths.main, widths.alt) }]}>
      <Animated.View
        style={main}
        accessibilityElementsHidden={showAlt}
        importantForAccessibility={showAlt ? 'no-hide-descendants' : 'auto'}
      >
        <ThemedText
          variant="header"
          numberOfLines={1}
          style={styles.title}
          onLayout={(e) => measure('main')(e.nativeEvent.layout.width)}
        >
          {title}
        </ThemedText>
      </Animated.View>
      <Animated.View
        style={[styles.alt, alt]}
        accessibilityElementsHidden={!showAlt}
        importantForAccessibility={showAlt ? 'auto' : 'no-hide-descendants'}
      >
        <ThemedText
          variant="header"
          numberOfLines={1}
          style={styles.title}
          onLayout={(e) => measure('alt')(e.nativeEvent.layout.width)}
        >
          {altTitle}
        </ThemedText>
      </Animated.View>
    </View>
  );
}

/** An unseen copy of the title sits between the arrows, so they keep their distance at any width. */
function Stepper({ stepper, title }: { stepper: HeaderStepper; title: string }) {
  const theme = useTheme();
  const fix = theme.fix;
  return (
    <FadeSwapView
      shown={stepper.shown}
      late
      instant={stepper.instant}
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
        style={[styles.title, styles.ghost, { minWidth: fix.stepTitleMin }]}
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

function Chevron({ over, hidden, instant }: { over: boolean; hidden: boolean; instant: boolean }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(over ? 180 : 0);
  useEffect(() => {
    const to = over ? 180 : 0;
    turn.set(
      reduceMotion
        ? to
        : withTiming(to, {
            ...evenWhenReduced,
            duration: theme.motion.duration.swap,
            easing: bezier(theme.motion.easing.out),
          }),
    );
  }, [over, reduceMotion, theme.motion, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  const fade = useFadeSwap(!hidden, { instant });
  return (
    <Animated.View style={[styles.chevron, fade]} pointerEvents="none">
      <Animated.View style={[{ opacity: theme.roundFade.chevron }, style]}>
        <Icon name="chevronDown" size={theme.round.chevron} color={theme.colors.text} />
      </Animated.View>
    </Animated.View>
  );
}

export function useHeaderBottom(): number {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return insets.top + theme.layout.headerOffset + theme.layout.iconButtonSize;
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleBox: {
    flex: 1,
    alignSelf: 'stretch',
  },
  titleSlot: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
  },
  titleButton: {
    justifyContent: 'center',
  },
  switchPad: {
    paddingHorizontal: 30,
  },
  chevron: {
    position: 'absolute',
    right: 8,
    top: 13,
  },
  pair: {
    alignItems: 'center',
  },
  stepper: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: {
    opacity: 0,
  },
  arrow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  alt: {
    position: 'absolute',
    top: 0,
    left: -40,
    right: -40,
    alignItems: 'center',
  },
});
