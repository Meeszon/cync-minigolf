// DEV TOOL: the dev strip, floating over every screen (mounted once, by DevTools). Its
// actions follow the screen you are on, to move through the app quickly: a new round from Join,
// straight to the round from Pick your ball, the round's moments while you watch them, and so on.
// Panel, the venue and Reset are always there.
//
// It is a plain view over the navigator, not a page: no screen loses focus, so the round is not
// covered and a hole in one made from here plays at once. Drag it by its bar (or the folded tab);
// it docks to the nearer edge, above the bottom's buttons. It folds itself while the keyboard is up.
// Folded or not, and where it sits, are kept.

import { router, usePathname } from 'expo-router';
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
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
import { simulatorControls, useRound } from '@/round/app-round';
import { AUTOPLAY_SPEEDS, type AutoplaySpeed } from '@/round/simulator';
import { useVenueStore } from '@/venue/venue-store';
import { venueIds, venues } from '@/venue/venues';

import {
  backToJoin,
  couponHoleInOne,
  fillNames,
  finishedRound,
  freshRound,
  rejoinRound,
  resetRound,
  sense,
  skipToRound,
} from './dev-actions';
import { DevAction, DevSegmented, DevText, devColors, type DevOption } from './dev-ui';
import { clampDock, dockAfterDrag, dockX, type DockArea } from './dock';
import { nameOf } from './format';
import { useStripStore } from './strip-store';
import { stripScreen, type StripScreen } from './strip-plan';
import { liveStrokes, turnControls } from './turn-controls';

const WIDTH = 232;
const TAB = { width: 52, height: 44 };
/** A touch that moves this far (pt) is a drag, not a tap. */
const DRAG_SLOP = 6;
/** Kept clear above the safe area at the bottom: the screens' primary buttons and the nav. */
const BOTTOM_CLEAR = 128;

type Play = 'pause' | AutoplaySpeed;
const PLAY_OPTIONS: DevOption<Play>[] = [
  { value: 'pause', label: '❚❚' },
  ...AUTOPLAY_SPEEDS.map((speed) => ({ value: speed, label: `${speed}×` })),
];
const BALL_COUNTS: DevOption<number>[] = [2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n}` }));
const VENUES = venueIds.map((id) => ({ value: id, label: venues[id].name }));

/** The keyboard's height while it is up, else 0. */
function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', (e) =>
      setHeight(e.endCoordinates.height),
    );
    const showDid = Keyboard.addListener('keyboardDidShow', (e) =>
      setHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener('keyboardWillHide', () => setHeight(0));
    const hideDid = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => [show, showDid, hide, hideDid].forEach((sub) => sub.remove());
  }, []);
  return height;
}

/** The dev strip, over the navigator. */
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
  // Folded while the keyboard is up, so it never sits on a field the keyboard lifted.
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
  const sizeHeight = collapsed ? TAB.height : measured || 300;
  // By default just under the header, on the right.
  const side = savedDock?.side ?? 'right';
  const y = savedDock?.y ?? headerBottom + 8;

  // The drag: the strip follows the finger, then springs into its dock.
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
            <DevText size={12} weight="700" color={devColors.secondary}>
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
            {screen === 'join' ? <JoinActions /> : null}
            {screen === 'pick' ? <PickActions /> : null}
            {screen === 'round' ? <RoundActions /> : null}
            {screen === 'group' ? <GroupActions /> : null}
            {screen === 'results' ? <ResultsActions /> : null}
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
  dev: 'Dev',
  other: 'Screen',
};

/** The bar: the screen and the round at a glance (drag here), and fold. */
function StripBar({ screen, onFold }: { screen: StripScreen; onFold: () => void }) {
  const game = useRound((s) => s.game);
  const sim = useSyncExternalStore(simulatorControls.subscribeStatus, simulatorControls.getStatus);
  const turn = !game
    ? 'no round'
    : game.status !== 'playing'
      ? game.status
      : `H${game.currentHole ?? '–'} ${nameOf(game, game.activeBall)} ${liveStrokes(game)}`;
  return (
    <View style={styles.bar}>
      <View style={styles.barText}>
        <DevText size={12} mono color={devColors.text} numberOfLines={1}>
          {`${SCREEN_NAMES[screen]} · ${turn}`}
        </DevText>
        <DevText size={11} mono color={devColors.secondary} numberOfLines={1}>
          {sim
            ? `${sim.joinCode} · cpn ${sim.coupon} · ${sim.playing ? `▶${sim.speed}×` : '❚❚'}`
            : 'no simulated round'}
        </DevText>
      </View>
      <DevAction compact label="–" accessibilityLabel="Fold the dev strip" onPress={onFold} />
    </View>
  );
}

function Pair({ children }: { children: ReactNode }) {
  return <View style={styles.pair}>{children}</View>;
}

function BallCount() {
  const ballCount = useStripStore((s) => s.ballCount);
  const setBallCount = useStripStore((s) => s.setBallCount);
  return (
    <DevSegmented
      compact
      accessibilityLabel="Balls"
      options={BALL_COUNTS}
      value={ballCount}
      onChange={setBallCount}
    />
  );
}

function JoinActions() {
  const ballCount = useStripStore((s) => s.ballCount);
  const sim = useSyncExternalStore(simulatorControls.subscribeStatus, simulatorControls.getStatus);
  return (
    <>
      <BallCount />
      <Pair>
        <DevAction
          compact
          grow
          tone="accent"
          label="New round"
          accessibilityLabel="Join a new simulated round"
          onPress={() => void freshRound('join', ballCount)}
        />
        <DevAction
          compact
          grow
          label="→ Round"
          accessibilityLabel="New round, straight to the round"
          onPress={() => void freshRound('join', ballCount, true)}
        />
      </Pair>
      <DevAction
        compact
        label={sim ? `Rejoin ${sim.joinCode}` : 'Rejoin'}
        accessibilityLabel="Join the simulated round again"
        disabled={!sim}
        onPress={() => void rejoinRound()}
      />
    </>
  );
}

function PickActions() {
  const sim = useSyncExternalStore(simulatorControls.subscribeStatus, simulatorControls.getStatus);
  return (
    <>
      <DevAction
        compact
        tone="accent"
        label="Skip to the round"
        accessibilityLabel="Take a ball, name it and go on to the round"
        onPress={() => void skipToRound()}
      />
      <Pair>
        <DevAction
          compact
          grow
          label="Fill names"
          accessibilityLabel="Name the balls nobody has named"
          onPress={fillNames}
        />
        <DevAction
          compact
          grow
          label="Phone joins"
          disabled={!sim}
          onPress={() => simulatorControls.simulatePhoneJoin()}
        />
      </Pair>
    </>
  );
}

function RoundActions() {
  const game = useRound((s) => s.game);
  const round = useRound((s) => s.round);
  const strokeCap = useRound((s) => s.rules.strokeCap);
  const sim = useSyncExternalStore(simulatorControls.subscribeStatus, simulatorControls.getStatus);
  const ended = sim?.endedBy != null;
  const turn = turnControls(game, round, { simulated: !!sim, ended, strokeCap });
  const play: Play | null = !sim ? null : sim.playing ? sim.speed : 'pause';
  const playing = !!sim && !ended && game?.status !== 'ended';

  return (
    <>
      <Pair>
        {turn.canTee ? (
          <DevAction
            compact
            grow
            label="Tee 1"
            accessibilityLabel="Ball on tee 1"
            onPress={() => sense(turn.events.tee)}
          />
        ) : (
          <DevAction
            compact
            grow
            label="Stroke"
            disabled={!turn.canSense}
            onPress={() => sense(turn.events.stroke)}
          />
        )}
        <DevAction
          compact
          grow
          label="Holed"
          disabled={!turn.canSense}
          onPress={() => sense(turn.events.holed)}
        />
      </Pair>
      <Pair>
        <DevAction
          compact
          grow
          tone="accent"
          label="Hole in one"
          disabled={!turn.canHoleInOne}
          onPress={() => sense(turn.events.holed)}
        />
        <DevAction
          compact
          grow
          tone="accent"
          label="Coupon HIO"
          accessibilityLabel="Coupon hole in one"
          disabled={!playing}
          onPress={() => void couponHoleInOne()}
        />
      </Pair>
      <Pair>
        <DevAction
          compact
          grow
          tone="danger"
          label="End"
          accessibilityLabel="End the round (desk)"
          disabled={!sim || ended}
          onPress={() => simulatorControls.endRound('desk')}
        />
        <DevAction
          compact
          grow
          tone="accent"
          label="Finish"
          accessibilityLabel="Play the rest of the round at once"
          disabled={!playing}
          onPress={() => simulatorControls.playToEnd()}
        />
      </Pair>
      <DevSegmented
        compact
        accessibilityLabel="Autoplay"
        options={PLAY_OPTIONS}
        value={play}
        disabled={!sim}
        onChange={(value) => {
          if (value === 'pause') simulatorControls.pause();
          else simulatorControls.play(value);
        }}
      />
    </>
  );
}

function GroupActions() {
  const sim = useSyncExternalStore(simulatorControls.subscribeStatus, simulatorControls.getStatus);
  return (
    <Pair>
      <DevAction
        compact
        grow
        label="Phone joins"
        disabled={!sim}
        onPress={() => simulatorControls.simulatePhoneJoin()}
      />
      <DevAction
        compact
        grow
        label="Fill names"
        accessibilityLabel="Name the balls nobody has named"
        onPress={fillNames}
      />
    </Pair>
  );
}

function ResultsActions() {
  const ballCount = useStripStore((s) => s.ballCount);
  return (
    <>
      <BallCount />
      <Pair>
        <DevAction
          compact
          grow
          tone="accent"
          label="New round"
          accessibilityLabel="Join a new simulated round"
          onPress={() => void freshRound('results', ballCount)}
        />
        <DevAction compact grow label="Back to Join" onPress={backToJoin} />
      </Pair>
      <DevAction
        compact
        tone="accent"
        label="Finished round"
        accessibilityLabel="A new simulated round, played to the end, on to Results"
        onPress={() => void finishedRound('results', ballCount)}
      />
    </>
  );
}

/** On every screen: the full panel, the venue, and Reset. */
function AlwaysActions() {
  const venueId = useVenueStore((s) => s.venueId);
  const setVenueId = useVenueStore((s) => s.setVenueId);
  return (
    <View style={styles.always}>
      <DevSegmented
        compact
        accessibilityLabel="Venue"
        options={VENUES}
        value={venueId}
        onChange={setVenueId}
      />
      <Pair>
        <DevAction
          compact
          grow
          label="Panel"
          accessibilityLabel="Open the dev panel"
          onPress={() => router.push('/dev/panel')}
        />
        <DevAction
          compact
          grow
          tone="danger"
          label="Reset"
          accessibilityLabel="Reset: leave and forget the simulated round"
          onPress={() => void resetRound()}
        />
      </Pair>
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
  pair: {
    flexDirection: 'row',
    gap: 4,
  },
  always: {
    gap: 4,
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: devColors.separator,
  },
});
