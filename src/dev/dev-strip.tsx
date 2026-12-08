// A plain view over the navigator, not a route: no screen loses focus, so moments play at once.

import { usePathname } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Keyboard,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHeaderBottom } from '@/components/screen/screen-header';
import { useRound } from '@/round/app-round';

import { DevAction, DevText, devColors } from './dev-ui';
import { clampDock, dockAfterDrag, dockX, type DockArea } from './dock';
import { nameOf } from './format';
import { AlwaysActions, ScreenActions } from './strip-actions';
import { stripScreen, type StripScreen } from './strip-plan';
import { useStripStore } from './strip-store';
import { liveStrokes } from './turn-controls';
import { useSimulator } from './use-simulator';

const WIDTH = 232;
const TAB = { width: 44, height: 32 };
const DRAG_SLOP = 6;
/** Keeps the screens' primary buttons clear. */
const BOTTOM_CLEAR = 128;

// Only once the keyboard has settled: a commit as it starts moving can stall the app's own motion.
function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

export function DevStrip() {
  const pathname = usePathname();
  const screen = stripScreen(pathname);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const keyboard = useKeyboardHeight();
  const savedCollapsed = useStripStore((s) => s.collapsed);
  const savedDock = useStripStore((s) => s.dock);
  const setDock = useStripStore((s) => s.setDock);
  const setCollapsed = useStripStore((s) => s.setCollapsed);
  const [measured, setMeasured] = useState(0);
  // Folded while the keyboard is up, so it never covers the field being typed in.
  const collapsed = savedCollapsed || keyboard > 0;

  const area = useMemo<DockArea>(
    () => ({
      width,
      height,
      top: insets.top + 4,
      bottom: Math.max(insets.bottom + BOTTOM_CLEAR, keyboard + 4),
      inset: 6,
    }),
    [height, insets.bottom, insets.top, keyboard, width],
  );
  const sizeWidth = collapsed ? TAB.width : WIDTH;
  const sizeHeight = collapsed ? TAB.height : measured || 160;
  const side = savedDock?.side ?? 'right';
  const y = savedDock?.y ?? headerBottom + 8;

  const [pan] = useState(() => new Animated.ValueXY());
  const { dock, left, responder } = useMemo(() => {
    const size = { width: sizeWidth, height: sizeHeight };
    const docked = clampDock({ side, y }, size, area);
    const x = dockX(docked, size, area);
    const handlers = PanResponder.create({
      // Taps go to the buttons; a move takes over (from a button too).
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > DRAG_SLOP,
      onPanResponderMove: (_, g) => pan.setValue({ x: g.dx, y: g.dy }),
      onPanResponderRelease: (_, g) => {
        const next = dockAfterDrag(docked, { dx: g.dx, dy: g.dy }, size, area);
        const nextX = dockX(next, size, area);
        pan.setValue({ x: x + g.dx - nextX, y: docked.y + g.dy - next.y });
        setDock(next);
        Animated.spring(pan, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
          speed: 24,
          bounciness: 4,
        }).start();
      },
      onPanResponderTerminate: () =>
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start(),
    });
    return { dock: docked, left: x, responder: handlers };
  }, [area, pan, setDock, side, sizeHeight, sizeWidth, y]);
  const transform = useMemo(() => pan.getTranslateTransform(), [pan]);

  if (screen === 'dev') return null;

  const onLayout = (e: LayoutChangeEvent) => {
    if (!collapsed) setMeasured(Math.round(e.nativeEvent.layout.height));
  };

  return (
    <Animated.View
      onLayout={onLayout}
      style={[
        styles.strip,
        collapsed ? styles.tab : { width: WIDTH },
        { left, top: dock.y, transform },
      ]}
    >
      {collapsed ? (
        <View {...responder.panHandlers} style={styles.fill}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open the dev strip"
            onPress={() => {
              Keyboard.dismiss();
              setCollapsed(false);
            }}
            style={styles.tabButton}
          >
            <DevText size={11} weight="700" color={devColors.secondary}>
              DEV
            </DevText>
          </Pressable>
        </View>
      ) : (
        <>
          <View {...responder.panHandlers}>
            <StripBar screen={screen} onFold={() => setCollapsed(true)} />
          </View>
          <View style={styles.controls}>
            <ScreenActions screen={screen} />
            <AlwaysActions />
          </View>
        </>
      )}
    </Animated.View>
  );
}

const SCREEN_NAMES: Record<StripScreen, string> = {
  join: 'Join',
  pick: 'Pick / name / group',
  round: 'Round',
  group: 'Group in round',
  results: 'Results',
  returnBalls: 'Return balls',
  dev: 'Dev',
  other: 'Screen',
};

function StripBar({ screen, onFold }: { screen: StripScreen; onFold: () => void }) {
  const game = useRound((s) => s.game);
  const sim = useSimulator();
  const turn = !game
    ? 'no round'
    : game.status !== 'playing'
      ? game.status
      : `H${game.currentHole ?? '–'} ${nameOf(game, game.activeBall)} ${game.activeOnTee ? liveStrokes(game) : 'to tee'}`;
  return (
    <View style={styles.bar}>
      <View style={styles.barText}>
        <DevText size={11} mono color={devColors.text} numberOfLines={1}>
          {`${SCREEN_NAMES[screen]} · ${turn}`}
        </DevText>
        <DevText size={10} mono color={devColors.secondary} numberOfLines={1}>
          {sim
            ? `${sim.joinCode} · cpn ${sim.coupon} · ${sim.playing ? `▶${sim.speed}×` : '❚❚'}`
            : 'no simulated round'}
        </DevText>
      </View>
      <DevAction compact label="–" accessibilityLabel="Fold the dev strip" onPress={onFold} />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    position: 'absolute',
    zIndex: 100,
    elevation: 100,
    backgroundColor: 'rgba(14, 14, 16, 0.94)',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: devColors.separator,
    overflow: 'hidden',
  },
  tab: {
    width: TAB.width,
    height: TAB.height,
  },
  fill: {
    flex: 1,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 4,
    paddingVertical: 2,
    backgroundColor: devColors.surface,
  },
  barText: {
    flex: 1,
  },
  controls: {
    gap: 4,
    padding: 4,
  },
});
