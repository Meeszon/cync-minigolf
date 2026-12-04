import { useCameraPermissions } from 'expo-camera';
import { useEffect } from 'react';
import { AppState, Linking, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { CodeBoxes } from '@/components/code/code-boxes';
import { Keypad } from '@/components/code/keypad';
import { bezier, GlideView } from '@/components/motion';
import { BottomNav } from '@/components/nav/bottom-nav';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import type { JoinStatus } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { ScanWindow, type CameraAccess } from './scan-window';
import { useJoinFlow } from './use-join-flow';

const ERRORS = {
  wrongCode: "That code doesn't match a round. Check your receipt.",
  // Round service unreachable: the same line, in other words.
  unreachable: "Couldn't reach the round. Check your connection and try again.",
} as const;

interface JoinScreenProps {
  join: (code: string) => Promise<JoinStatus>;
  /** The code was right: on to Pick your ball. */
  onJoined: () => void;
  /** False while the screen is covered (or still gliding in): the camera pauses. */
  cameraLive?: boolean;
}

/**
 * Join a round (Scan-CameraOff, -CameraOn and -Code on All screens): the camera window with the
 * code boxes under it. Tap the window to turn the camera on and scan the receipt's QR, or tap the
 * boxes to type its 4-digit code on the number pad.
 */
export function JoinScreen({ join, onJoined, cameraLive = true }: JoinScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const flow = useJoinFlow({ join, onJoined, reduceMotion });
  const { state } = flow;
  const access = useCameraAccess(flow.cameraOn);

  const enableCamera = async () => {
    // Said no before: iOS won't ask again, so the same window takes you to Settings.
    if (access.state === 'denied') {
      void Linking.openSettings();
      return;
    }
    if ((await access.request()).granted) flow.cameraOn();
  };

  // Where things sit, from the artboard (390 × 844), measured from the header and the window.
  const headerBottom = useHeaderBottom();
  const windowSize = Math.min(318, width - 72);
  const windowTop = headerBottom + 70;
  const lineTop = windowTop + windowSize + 22;
  const boxesTop = lineTop + 70;
  const { codeBoxHeight } = theme.layout;
  // Typing the code: the line and the boxes travel up under the header.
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
        // OPEN: Help and Profile. Where these go is not designed yet.
        left={<RoundIconButton icon="help" label="Help" />}
        title="Join a round"
        right={<RoundIconButton icon="profile" label="Profile" />}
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
            access={access.state}
            locked={state.locked}
            scanning={!typing && !state.busy && !state.accepted}
            active={cameraLive && !typing && !state.accepted}
            onEnable={() => void enableCamera()}
            onScanned={flow.scanned}
          />
        </Animated.View>

        <Animated.View
          style={[styles.absolute, styles.line, { top: lineTop, height: 44 }, motion.line]}
          pointerEvents="none"
        >
          <Animated.View style={[StyleSheet.absoluteFill, motion.lineA]}>
            <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.centre}>
              Scan the QR on your receipt, or tap the boxes to type its code.
            </ThemedText>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, motion.lineB]}>
            <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.centre}>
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

        <BottomNav
          centre={{ kind: 'join' }}
          // Order and Stats come in M2.
          style={motion.nav}
          inert={typing}
        />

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
    </Screen>
  );
}

/** Camera permission, checked again when the app comes back (e.g. from Settings). */
function useCameraAccess(onGranted: () => void) {
  const [permission, request, check] = useCameraPermissions();
  const granted = permission?.granted ?? false;

  // Allowed before (or just now, in Settings): the camera is on by itself; the phone only asks once.
  useEffect(() => {
    if (granted) onGranted();
  }, [granted, onGranted]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void check();
    });
    return () => sub.remove();
  }, [check]);

  const state: CameraAccess = !permission
    ? 'unknown'
    : permission.granted
      ? 'granted'
      : permission.canAskAgain
        ? 'ask'
        : 'denied';
  return { state, request };
}

interface JoinMotionInput {
  typing: boolean;
  padShown: boolean;
  error: boolean;
  accepted: boolean;
  /** How far the line and the boxes travel up while typing. */
  lineShift: number;
  boxesShift: number;
}

/**
 * The walkthrough's motion between scanning and typing (Glide, vertical): the window glides out
 * 12 px up (140 ms) and back (260 ms from 80 ms); the pad glides in from below; the line's words
 * crossfade; the nav fades; the line and the boxes travel up (360 ms). Under reduced motion only
 * opacity changes, and things that move jump.
 */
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
