import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { ScanWindow } from '@/components/camera/scan-window';
import { useCamera } from '@/components/camera/use-camera';
import { CodeBoxes } from '@/components/code/code-boxes';
import { Keypad } from '@/components/code/keypad';
import { bezier, GlideView } from '@/components/motion';
import { BottomNav, useBottomNavSpace } from '@/components/nav/bottom-nav';
import { HeaderSwap } from '@/components/screen/header-swap';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { HELP_BUTTON_LABEL, HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { ThemedText } from '@/components/themed-text';
import { VenueBadge } from '@/components/venue-badge';
import type { JoinStatus } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { HELP_COPY } from '../help-copy';
import { useJoinFlow } from './use-join-flow';

/** The share of the free space above the stack: a touch over the middle reads as centred. */
const ABOVE_SHARE = 0.45;
const MIN_UNDER_HEADER = 32;
const LINE_ABOVE = 30;
const LINE_HEIGHT = 44;
const LINE_BELOW = 34;

const ERRORS = {
  wrongCode: "That code doesn't match a round. Check your receipt.",
  unreachable: "Couldn't reach the round. Check your connection and try again.",
} as const;

export interface JoinScreenProps {
  join: (code: string) => Promise<JoinStatus>;
  onJoined: () => void;
  onOrder?: () => void;
  onStats?: () => void;
  /** The round's coupon waits in Order. */
  orderBadge?: boolean;
  /** False while the screen is covered (or still gliding in): the camera goes off. */
  cameraLive?: boolean;
}

/** Join a round: scan the receipt's QR in the camera window, or type its 4-digit code. */
export function JoinScreen({
  join,
  onJoined,
  onOrder,
  onStats,
  orderBadge,
  cameraLive = true,
}: JoinScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const flow = useJoinFlow({ join, onJoined, reduceMotion });
  const { state } = flow;
  const camera = useCamera(flow.cameraOn, flow.cameraOff);
  const help = useHelpSheet();
  const { cameraOff } = flow;

  useEffect(() => {
    if (!cameraLive) cameraOff();
  }, [cameraLive, cameraOff]);

  // Artboard points, measured from the header and the window.
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const { codeBoxHeight } = theme.layout;
  const windowSize = Math.min(318, width - 72);
  // The window, its line and the boxes centre as one stack between the header and the nav.
  const stack = windowSize + LINE_ABOVE + LINE_HEIGHT + LINE_BELOW + codeBoxHeight;
  const free = height - navSpace - headerBottom - stack;
  const windowTop = headerBottom + Math.max(MIN_UNDER_HEADER, free * ABOVE_SHARE);
  const lineTop = windowTop + windowSize + LINE_ABOVE;
  const boxesTop = lineTop + LINE_HEIGHT + LINE_BELOW;
  const lineShift = headerBottom + 58 - lineTop;
  const boxesShift = headerBottom + 108 - boxesTop;
  const errorTop =
    state.mode === 'code' ? headerBottom + 204 : boxesTop + codeBoxHeight + theme.spacing.md;

  const typing = state.mode === 'code';
  const padShown = typing && !state.accepted;
  const motion = useJoinMotion({
    typing,
    padShown,
    error: !!state.error,
    accepted: state.accepted,
    lineShift,
    boxesShift,
  });

  return (
    <Screen testID="join-screen">
      <ScreenHeader
        left={
          <HeaderSwap
            swapped={typing}
            before={<VenueBadge />}
            after={<RoundIconButton icon="back" label="Back" onPress={flow.closeCode} />}
          />
        }
        title="Join a round"
        right={<RoundIconButton icon="question" label={HELP_BUTTON_LABEL} onPress={help.show} />}
      />

      {/* Before the content: the number pad comes up over it. */}
      <BottomNav
        centre={{ kind: 'join' }}
        style={motion.nav}
        inert={typing || state.busy || state.accepted}
        orderBadge={orderBadge}
        onOrder={onOrder}
        onStats={onStats}
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.absolute,
            { top: windowTop, left: (width - windowSize) / 2 },
            motion.window,
          ]}
          pointerEvents={typing ? 'none' : 'auto'}
        >
          <ScanWindow
            size={windowSize}
            cameraOn={state.cameraOn}
            access={camera.access}
            locked={state.locked}
            scanning={!typing && !state.busy && !state.accepted && !help.open}
            active={cameraLive && !typing && !state.accepted}
            onEnable={() => void camera.enable()}
            onScanned={flow.scanned}
          />
        </Animated.View>

        <Animated.View
          style={[styles.absolute, styles.line, { top: lineTop, height: LINE_HEIGHT }, motion.line]}
          pointerEvents="none"
        >
          <Animated.View style={[StyleSheet.absoluteFill, motion.lineA]}>
            <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.centre}>
              Scan the QR on your receipt, or tap the boxes to type its code.
            </ThemedText>
          </Animated.View>
          <Animated.View style={[styles.lineWide, motion.lineB]}>
            <ThemedText
              variant="body"
              color={theme.colors.textSecondary}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={styles.centre}
            >
              Type the 4-digit code on your receipt.
            </ThemedText>
          </Animated.View>
        </Animated.View>

        <Animated.View style={[styles.absolute, styles.boxes, { top: boxesTop }, motion.boxes]}>
          <CodeBoxes
            value={state.value}
            typing={typing && !state.busy}
            shakeCount={state.shakeCount}
            accepted={state.accepted}
            onPress={typing ? undefined : flow.openCode}
            accessibilityLabel={typing ? 'Round code' : 'Round code. Tap to type it.'}
            testID="join-code"
          />
        </Animated.View>

        <Animated.View
          style={[styles.absolute, styles.error, { top: errorTop }, motion.error]}
          pointerEvents="none"
        >
          <ThemedText
            variant="status"
            color={theme.colors.textSecondary}
            accessibilityLiveRegion="polite"
            style={styles.centre}
          >
            {state.error ? ERRORS[state.error] : ''}
          </ThemedText>
        </Animated.View>

        <Animated.View
          style={[
            styles.absolute,
            {
              left: theme.layout.screenInset,
              right: theme.layout.screenInset,
              bottom: Math.max(insets.bottom, theme.spacing.md),
            },
            motion.pad,
          ]}
          pointerEvents={padShown ? 'auto' : 'none'}
          accessibilityElementsHidden={!padShown}
          importantForAccessibility={padShown ? 'auto' : 'no-hide-descendants'}
        >
          <Keypad
            onDigit={flow.digit}
            onDelete={flow.deleteDigit}
            leftKey={{ icon: 'scanQr', label: 'Scan the QR instead', onPress: flow.closeCode }}
          />
        </Animated.View>
      </GlideView>

      <HelpSheet copy={HELP_COPY.join} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

interface JoinMotionInput {
  typing: boolean;
  padShown: boolean;
  error: boolean;
  accepted: boolean;
  lineShift: number;
  boxesShift: number;
}

// Scanning ⇄ typing. Under Reduce Motion only opacity changes; things that move jump.
function useJoinMotion({
  typing,
  padShown,
  error,
  accepted,
  lineShift,
  boxesShift,
}: JoinMotionInput) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { glide } = motion;
  const ease = bezier(motion.easing.out);

  const travel = useSharedValue(0);
  const away = useSharedValue(0);
  const lineSwap = useSharedValue(0);
  const nav = useSharedValue(1);
  const pad = useSharedValue(0);
  const errorOp = useSharedValue(0);
  const lineOp = useSharedValue(1);

  useEffect(() => {
    const to = typing ? 1 : 0;
    travel.set(withTiming(to, { duration: reduceMotion ? 0 : 360, easing: ease }));
    away.set(
      typing
        ? withTiming(1, { duration: glide.out, easing: ease })
        : withDelay(glide.gap, withTiming(0, { duration: glide.in, easing: ease })),
    );
    lineSwap.set(
      typing
        ? withDelay(glide.gap, withTiming(1, { duration: 180, easing: ease }))
        : withTiming(0, { duration: 100, easing: ease }),
    );
    nav.set(
      typing
        ? withTiming(0, { duration: 120, easing: ease })
        : withDelay(glide.gap, withTiming(1, { duration: 200, easing: ease })),
    );
  }, [away, ease, glide, lineSwap, nav, reduceMotion, travel, typing]);

  useEffect(() => {
    pad.set(
      padShown
        ? withDelay(glide.gap, withTiming(1, { duration: glide.in, easing: ease }))
        : withTiming(0, { duration: glide.out, easing: ease }),
    );
  }, [ease, glide, pad, padShown]);

  useEffect(() => {
    errorOp.set(withTiming(error ? 1 : 0, { duration: 180 }));
  }, [error, errorOp]);

  useEffect(() => {
    lineOp.set(withTiming(accepted ? 0 : 1, { duration: 200 }));
  }, [accepted, lineOp]);

  // Plain numbers, read on the UI thread.
  const windowAway = reduceMotion ? 0 : -glide.away;
  const padFrom = reduceMotion ? 0 : glide.away;

  return {
    window: useAnimatedStyle(() => ({
      opacity: 1 - away.get(),
      transform: [{ translateY: windowAway * away.get() }],
    })),
    line: useAnimatedStyle(() => ({
      opacity: lineOp.get(),
      transform: [{ translateY: lineShift * travel.get() }],
    })),
    lineA: useAnimatedStyle(() => ({ opacity: 1 - lineSwap.get() })),
    lineB: useAnimatedStyle(() => ({ opacity: lineSwap.get() })),
    boxes: useAnimatedStyle(() => ({ transform: [{ translateY: boxesShift * travel.get() }] })),
    nav: useAnimatedStyle(() => ({ opacity: nav.get() })),
    pad: useAnimatedStyle(() => ({
      opacity: pad.get(),
      transform: [{ translateY: padFrom * (1 - pad.get()) }],
    })),
    error: useAnimatedStyle(() => ({ opacity: errorOp.get() })),
  };
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  line: {
    left: 40,
    right: 40,
  },
  // Out to the screen's inset, so the typing line stays on one line in every venue's font.
  lineWide: {
    position: 'absolute',
    top: 0,
    left: -16,
    right: -16,
  },
  boxes: {
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  error: {
    left: 24,
    right: 24,
  },
  centre: {
    textAlign: 'center',
  },
});
