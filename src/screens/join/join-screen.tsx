import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { TextButton } from '@/components/buttons/text-button';
import { ScanWindow } from '@/components/camera/scan-window';
import { useCamera } from '@/components/camera/use-camera';
import { CodeBoxes } from '@/components/code/code-boxes';
import { Keypad, keypadHeight } from '@/components/code/keypad';
import { GlideView } from '@/components/motion';
import { BottomNav, useBottomNavSpace } from '@/components/nav/bottom-nav';
import { NavSwipe } from '@/components/nav/nav-swipe';
import { HeaderSwap } from '@/components/screen/header-swap';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { ThemedText } from '@/components/themed-text';
import { VenueBadge } from '@/components/venue-badge';
import type { JoinStatus } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { JOIN_LAYOUT, joinFrame } from './join-layout';
import { canRetry } from './join-view';
import { useJoin } from './use-join';
import { useJoinMotion } from './use-join-motion';

export interface JoinScreenProps {
  join: (code: string) => Promise<JoinStatus>;
  onJoined: () => void;
  onOrder?: () => void;
  onStats?: () => void;
  orderBadge?: boolean;
  cameraLive?: boolean;
  linkCode?: string | null;
  onLinkTaken?: () => void;
}

export function JoinScreen({
  join,
  onJoined,
  onOrder,
  onStats,
  orderBadge,
  cameraLive = true,
  linkCode = null,
  onLinkTaken,
}: JoinScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const flow = useJoin({ join, onJoined, reduceMotion });
  const { state } = flow;
  const camera = useCamera(flow.cameraOn, flow.cameraOff);
  const help = useHelpSheet();
  const { cameraOff, linked } = flow;

  useEffect(() => {
    if (!cameraLive) cameraOff();
  }, [cameraLive, cameraOff]);

  useEffect(() => {
    if (!linkCode) return;
    onLinkTaken?.();
    linked(linkCode);
  }, [linkCode, linked, onLinkTaken]);

  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const { codeBoxHeight } = theme.layout;
  const padBottom = Math.max(insets.bottom, theme.spacing.md);
  const frame = joinFrame({
    width,
    height,
    headerBottom,
    navSpace,
    codeBoxHeight,
    errorGap: theme.spacing.md,
    padTop: height - padBottom - keypadHeight(theme.layout),
  });
  const { windowSize, windowTop, lineTop, boxesTop, errorTop, lineSide } = frame;

  const typing = state.mode === 'code';
  const navInert = typing || state.busy || state.accepted;
  const padShown = typing && !state.accepted;
  const motion = useJoinMotion({
    typing,
    padShown,
    error: !!state.error,
    errorOnLine: frame.errorOnLine,
    accepted: state.accepted,
    lineShift: frame.lineShift,
    boxesShift: frame.boxesShift,
  });

  return (
    <Screen testID="join-screen">
      <ScreenHeader
        left={
          <HeaderSwap
            swapped={typing}
            before={<VenueBadge />}
            after={
              <RoundIconButton icon="back" label={copy.common.back} onPress={flow.closeCode} />
            }
          />
        }
        title={copy.join.title}
        right={<RoundIconButton icon="question" label={copy.common.help} onPress={help.show} />}
      />

      {/* Before the content: the number pad comes up over it. */}
      <BottomNav
        centre={{ kind: 'join' }}
        style={motion.nav}
        inert={navInert}
        orderBadge={orderBadge}
        onOrder={onOrder}
        onStats={onStats}
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <NavSwipe onOrder={onOrder} onStats={onStats} enabled={!navInert}>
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
            style={[
              styles.absolute,
              { top: lineTop, left: lineSide, right: lineSide, height: JOIN_LAYOUT.lineHeight },
              motion.line,
            ]}
            pointerEvents="none"
          >
            <Animated.View style={[StyleSheet.absoluteFill, motion.lineA]}>
              <ThemedText
                variant="body"
                color={theme.colors.textSecondary}
                maxFontSizeMultiplier={JOIN_LAYOUT.maxFontScale.line}
                style={styles.centre}
              >
                {copy.join.line}
              </ThemedText>
            </Animated.View>
            <Animated.View
              style={[
                styles.lineWide,
                {
                  left: theme.layout.screenInset - lineSide,
                  right: theme.layout.screenInset - lineSide,
                },
                motion.lineB,
              ]}
            >
              <ThemedText
                variant="body"
                color={theme.colors.textSecondary}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={styles.centre}
              >
                {copy.join.typingLine}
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
              accessibilityLabel={typing ? copy.join.code : copy.join.codeToType}
              testID="join-code"
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.absolute,
              styles.error,
              { top: state.mode === 'code' ? errorTop.code : errorTop.scan },
              motion.error,
            ]}
            pointerEvents="box-none"
          >
            <ThemedText
              variant="status"
              color={theme.colors.textSecondary}
              accessibilityLiveRegion="polite"
              maxFontSizeMultiplier={JOIN_LAYOUT.maxFontScale.error}
              style={styles.centre}
            >
              {state.error === 'wrongCode'
                ? copy.join.wrongCode
                : state.error === 'unreachable'
                  ? copy.error.unreachable
                  : ''}
            </ThemedText>
            {canRetry(state) ? (
              <TextButton
                label={copy.error.retry}
                height={frame.retryHeight}
                onPress={flow.retry}
              />
            ) : null}
          </Animated.View>

          <Animated.View
            style={[
              styles.absolute,
              {
                left: theme.layout.screenInset,
                right: theme.layout.screenInset,
                bottom: padBottom,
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
              leftKey={{ icon: 'scanQr', label: copy.join.scanInstead, onPress: flow.closeCode }}
            />
          </Animated.View>
        </NavSwipe>
      </GlideView>

      <HelpSheet copy={copy.help.join} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  // Out to the screen's inset, so the typing line stays on one line in every venue's font.
  lineWide: {
    position: 'absolute',
    top: 0,
  },
  boxes: {
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  error: {
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  centre: {
    textAlign: 'center',
  },
});
