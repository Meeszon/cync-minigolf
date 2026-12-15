import { useEffect, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, View, type HostInstance } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-provider';

import { Icon } from '../icon';
import {
  bezier,
  evenWhenReduced,
  glideInY,
  glideOutY,
  GlideView,
  SideGlideView,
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
  /** The title is a switch: a chevron shows beside it. */
  chevron?: boolean;
  /** What the switch opens is open: the chevron is turned over. */
  open?: boolean;
  onTitlePress?: () => void;
  titleAccessibilityLabel?: string;
  /** The title's button, to give it focus back. */
  titleRef?: Ref<HostInstance>;
  /** The title of a page beside this one; `onSide` glides it in from the right as the title goes left. */
  sideTitle?: string;
  onSide?: boolean;
  right?: ReactNode;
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
  open = false,
  onTitlePress,
  titleAccessibilityLabel,
  titleRef,
  sideTitle,
  onSide = false,
  right,
}: ScreenHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const k = theme.motion.glide.title;
  const main = (
    <Title
      title={title}
      dir={titleDir}
      swapKey={titleKey ?? title}
      chevron={chevron}
      open={open}
      onPress={onTitlePress}
      accessibilityLabel={titleAccessibilityLabel}
      buttonRef={titleRef}
    />
  );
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
      <GlideView k={k} style={styles.titleBox}>
        {sideTitle === undefined ? (
          main
        ) : (
          <>
            <SideGlideView place={onSide ? -1 : 0} k={k} style={StyleSheet.absoluteFill}>
              {main}
            </SideGlideView>
            <SideGlideView place={onSide ? 0 : 1} k={k} style={StyleSheet.absoluteFill}>
              <Title title={sideTitle} dir={titleDir} swapKey={sideTitle} />
            </SideGlideView>
          </>
        )}
      </GlideView>
      <Slot>{right}</Slot>
    </View>
  );
}

/** A title that glides in place when its key changes. */
function Title({
  title,
  dir,
  swapKey,
  chevron = false,
  open = false,
  onPress,
  accessibilityLabel,
  buttonRef,
}: {
  title: string;
  dir: GlideDirection;
  swapKey: string;
  chevron?: boolean;
  open?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  buttonRef?: Ref<HostInstance>;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const k = theme.motion.glide.title;
  const height = theme.layout.iconButtonSize;
  const text = (
    <>
      <ThemedText variant="header" numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      {chevron ? <Chevron open={open} /> : null}
    </>
  );
  return (
    <LayoutAnimationConfig skipEntering>
      <Animated.View
        key={swapKey}
        style={styles.titleSlot}
        entering={glideInY(dir, k, reduceMotion)}
        exiting={glideOutY(dir, k, reduceMotion)}
      >
        {onPress ? (
          <Pressable
            ref={buttonRef}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? title}
            aria-expanded={open}
            style={[styles.titleButton, styles.switchPad, { height }]}
          >
            {text}
          </Pressable>
        ) : (
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={title}
            style={[styles.titleButton, chevron && styles.switchPad, { height }]}
          >
            {text}
          </View>
        )}
      </Animated.View>
    </LayoutAnimationConfig>
  );
}

function Chevron({ open }: { open: boolean }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(open ? 180 : 0);
  useEffect(() => {
    const to = open ? 180 : 0;
    turn.set(
      reduceMotion
        ? to
        : withTiming(to, {
            ...evenWhenReduced,
            duration: theme.motion.duration.base,
            easing: bezier(theme.motion.easing.out),
          }),
    );
  }, [open, reduceMotion, theme.motion, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View
      style={[styles.chevron, { opacity: theme.roundFade.chevron }, style]}
      pointerEvents="none"
    >
      <Icon name="chevronDown" size={theme.round.chevron} color={theme.colors.text} />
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
});
