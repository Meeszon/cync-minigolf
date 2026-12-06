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
  /** A round icon button, or nothing. */
  left?: ReactNode;
  title: string;
  /**
   * When the title changes in place (Your ball → Your name): the old one glides out and the new
   * one in, upwards (1) or downwards (-1), half as far as content.
   */
  titleDir?: GlideDirection;
  /**
   * A title with the same key changes in place without the swap (the round's "Hole 1" → "Hole 2").
   * Defaults to the title itself.
   */
  titleKey?: string;
  /** The title is a switch (Hole N ⇄ Scores): a chevron shows beside it and it takes a tap. */
  chevron?: boolean;
  /**
   * The switch's other title ("Scores"), stacked on the title: `showAlt` swaps them in place with
   * the vertical Glide, half as far as content (to the other title upwards, back downwards), and
   * turns the chevron over (460 ms).
   */
  altTitle?: string;
  showAlt?: boolean;
  onTitlePress?: () => void;
  /** What tapping the title does, for VoiceOver. */
  titleAccessibilityLabel?: string;
  /**
   * The hole stepper (Fix a score): ‹ and › either side of the title. As it shows they fade in
   * and the switch's chevron fades out (`useFadeSwap`), the title staying where it is; the title
   * takes no tap meanwhile.
   */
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

/** The space a missing side button keeps, so the title stays centred. */
function Slot({ children }: { children?: ReactNode }) {
  const { layout } = useTheme();
  return <View style={{ width: layout.iconButtonSize }}>{children}</View>;
}

/**
 * The header row every screen has: a round button on each side and the page name between them
 * (18/22), 44 px tall, just under the status bar. In a screen Glide the title glides half as far
 * as the content and the buttons stay put.
 */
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
  // The walkthrough's switch: 30 each side, the chevron 8 from its right edge.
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
        {/* The first title just shows; a later one swaps in. */}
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

/**
 * Two titles in one place (the walkthrough's tA / tB): the one showing glides out half as far as
 * content, the other in. The box is as wide as the wider of the two (measured), as the
 * walkthrough's grid stacks them, so the chevron keeps its place and its gap to either.
 */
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

/**
 * ‹ and › either side of the title (the walkthrough's hole stepper: 36 × 44 each, 2 from a title
 * at least 84 wide). The title itself stays the header's own; between the arrows sits an unseen
 * copy of it, so they keep their distance from a title of any width. A hole that cannot be
 * reached fades its arrow to 30%.
 */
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

/**
 * The switch's chevron: turns over (180°, 460 ms) while the other title shows; fades out while
 * the hole stepper is up.
 */
function Chevron({ over, hidden, instant }: { over: boolean; hidden: boolean; instant: boolean }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(over ? 180 : 0);
  useEffect(() => {
    const to = over ? 180 : 0;
    // Reduced motion: nothing spins; it just turns.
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

/** Where the header row ends, for content placed under it. */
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
