import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-provider';

import { glideInY, glideOutY, GlideView, type GlideDirection } from '../motion';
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
  right?: ReactNode;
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
export function ScreenHeader({ left, title, titleDir = 1, right }: ScreenHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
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
            key={title}
            style={styles.titleSlot}
            entering={glideInY(titleDir, theme.motion.glide.title, reduceMotion)}
            exiting={glideOutY(titleDir, theme.motion.glide.title, reduceMotion)}
          >
            <ThemedText
              variant="header"
              accessibilityRole="header"
              numberOfLines={1}
              style={styles.title}
            >
              {title}
            </ThemedText>
          </Animated.View>
        </LayoutAnimationConfig>
      </GlideView>
      <Slot>{right}</Slot>
    </View>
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
});
