import { useEffect, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, View, type HostInstance } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { Icon } from '../icon';
import {
  bezier,
  evenWhenReduced,
  glideInY,
  glideOutY,
  LeaveView,
  GlideView,
  SideGlideView,
  type GlideDirection,
} from '../motion';
import { ThemedText } from '../themed-text';
import { useScreenInsets } from './use-screen-size';

interface ScreenHeaderProps {
  left?: ReactNode;
  title: string;
  titleDir?: GlideDirection;
  titleKey?: string;
  chevron?: boolean;
  open?: boolean;
  onTitlePress?: () => void;
  titleAccessibilityLabel?: string;
  titleRef?: Ref<HostInstance>;
  sideTitle?: string;
  onSide?: boolean;
  right?: ReactNode;
}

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
  const insets = useScreenInsets();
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
      <LeaveView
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
      </LeaveView>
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
  const insets = useScreenInsets();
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
    maxWidth: '100%',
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
