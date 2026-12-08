import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type HostInstance,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { TextButton } from '@/components/buttons/text-button';
import { Ground } from '@/components/ground';
import { GlideView, bezier, haptics, useSharedValues } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { ScoreGrid } from '@/components/scores/score-grid';
import { scoreGridMetrics, scoresLayout } from '@/components/scores/score-grid-layout';

import type { BallId, GameState, Round, ScoreField } from '@/domain';
import { scoresView } from '@/screens/round/scores-view';
import { useTheme } from '@/theme/theme-provider';

import { FlyLayer, measureView, type DiscSpots, type FlyLayerHandle } from './carry';
import { CloseResultsSheet } from './close-results-sheet';
import { Fireworks, type FireworkHole } from './fireworks';
import { planFireworks, type FireworksPlan } from './fireworks-plan';
import { LeaderboardCard, type LeaderboardCardHandle } from './leaderboard-card';
import { PodiumCard, type PodiumCardHandle } from './podium-card';
import { RaceCard, type RaceCardHandle } from './race-card';
import { ResultsHeader } from './results-header';
import { RESULTS, stageHeightIn } from './results-layout';
import { fitFor, resultsPlayers, resultsView } from './results-view';

type Step = 0 | 1 | 2;

const STEP_NAMES = ['The podium', 'Against par', 'The leaderboard'] as const;
const NEXT_LABELS = ['Next: against par', 'Next: the leaderboard', 'Home'] as const;
const HEADING_HEIGHT = 34;
const MEASURE_AFTER = 500;

interface ResultsScreenProps {
  game: GameState;
  round: Round;
  you: BallId | null;
  field: ScoreField | null;
  onHome: () => void;
  onShare: () => void;
}

export function ResultsScreen({ game, round, you, field, onHome, onShare }: ResultsScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const reduceMotion = useReducedMotion();

  const [stage, setStage] = useState<{ width: number; height: number } | null>(null);
  const players = useMemo(() => resultsPlayers(game, round, you), [game, round, you]);
  // The podium shows from the first frame, sized before the stage is measured.
  const stageHeight =
    stage?.height ??
    stageHeightIn(window.height - headerBottom - insets.bottom, theme.layout.buttonHeight);
  const fit = fitFor(players, HEADING_HEIGHT, stageHeight);
  const view = useMemo(
    () => resultsView(game, round, { you, field, podiumFit: fit }),
    [field, fit, game, round, you],
  );

  const [step, setStep] = useState<Step>(0);
  const stepRef = useRef(step);
  const busy = useRef(false);
  const podium = useRef<PodiumCardHandle>(null);
  const race = useRef<RaceCardHandle>(null);
  const board = useRef<LeaderboardCardHandle>(null);
  const fly = useRef<FlyLayerHandle>(null);
  const buttonsRef = useRef<HostInstance>(null);
  // The race plays the first time it is reached; later visits show it at rest.
  const raced = useRef(false);

  const carried = useSharedValues([false, false, false]);
  const shown = useSharedValues([1, 0, 0]);
  const shift = useSharedValues([0, 0, 0]);

  const [fireworks, setFireworks] = useState<FireworksPlan | null>(null);
  const [holes, setHoles] = useState<FireworkHole[]>([]);

  const startFireworks = useCallback(
    async (delay: number, short: boolean) => {
      if (reduceMotion) return;
      const [crown, podiumHoles, buttons] = await Promise.all([
        podium.current?.crown(),
        podium.current?.holes(),
        measureView(buttonsRef),
      ]);
      if (!crown) return;
      const buttonHole = buttons ? [{ ...buttons, radius: theme.layout.iconButtonSize / 2 }] : [];
      setHoles([...(short ? [] : (podiumHoles ?? [])), ...buttonHole]);
      setFireworks(
        planFireworks({
          crownX: crown.x,
          crownY: crown.y,
          width: window.width,
          height: window.height,
          safeTop: insets.top,
          delay,
          short,
          random: Math.random,
        }),
      );
    },
    [insets.top, reduceMotion, theme.layout.iconButtonSize, window.height, window.width],
  );

  const fireworksTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealPodium = useCallback(() => {
    const fireworksAt = podium.current?.reveal() ?? 0;
    setFireworks(null);
    if (fireworksTimer.current) clearTimeout(fireworksTimer.current);
    // Measured once the screen's glide has settled, so the crown is where it stays.
    const measureAt = Math.min(fireworksAt, MEASURE_AFTER);
    fireworksTimer.current = setTimeout(() => {
      if (stepRef.current === 0) void startFireworks(fireworksAt - measureAt, false);
    }, measureAt);
  }, [startFireworks]);
  useEffect(() => () => clearTimeout(fireworksTimer.current ?? undefined), []);

  // The reveal starts as the screen arrives, so the podium never shows at rest first.
  const arrived = useRef(false);
  useLayoutEffect(() => {
    if (arrived.current) return;
    arrived.current = true;
    revealPodium();
  }, [revealPodium]);

  const discsOf = (s: Step): Promise<DiscSpots> =>
    (s === 0
      ? podium.current?.discs()
      : s === 1
        ? race.current?.discs()
        : board.current?.discs()) ?? Promise.resolve({});

  const yourFieldPlace = view.leaderboard?.flags.find((f) => f.players.some((p) => p.you))?.place;

  const go = async (to: number) => {
    if (busy.current || to === step || to < 0 || to > 2) return;
    busy.current = true;
    const from = step;
    const next = to as Step;
    const forward = next > from;
    const ms = forward ? RESULTS.carry.forward : RESULTS.carry.back;

    const racing = next === 1 && forward && !raced.current;
    if (next === 1) race.current?.prepare(racing);
    if (from === 1) race.current?.stop();
    if (from === 0) setFireworks(null);
    const [a, b] = reduceMotion ? [{}, {}] : await Promise.all([discsOf(from), discsOf(next)]);

    setStep(next);
    crossFade(from, next, forward ? 1 : -1);
    if (!reduceMotion) {
      const leaving = carried[from];
      const arriving = carried[next];
      leaving.set(true);
      arriving.set(true);
      fly.current?.fly(a, b, ms, () => {
        'worklet';
        leaving.set(false);
        arriving.set(false);
      });
    }
    const landAt = reduceMotion ? 0 : ms;
    if (next === 0) podium.current?.show();
    if (racing) {
      raced.current = true;
      race.current?.replayAfter(landAt + RESULTS.raceAfterLanding);
    }
    if (next === 2) {
      board.current?.enter(landAt);
      if (yourFieldPlace !== undefined && yourFieldPlace <= 3) void startFireworks(landAt, true);
    }
    setTimeout(() => {
      busy.current = false;
      haptics.tick();
    }, landAt);
  };

  const crossFade = (from: Step, to: Step, dir: 1 | -1) => {
    const out = bezier(theme.motion.easing.out);
    [shown[from], shown[to], shift[from], shift[to]].forEach((v) => cancelAnimation(v));
    if (reduceMotion) {
      shown[from].set(0);
      shown[to].set(0);
      shown[to].set(withTiming(1, { duration: 200 }));
      return;
    }
    const leavingShift = shift[from];
    shown[from].set(
      withTiming(0, { duration: 140, easing: out }, (done) => {
        'worklet';
        if (done) leavingShift.set(0);
      }),
    );
    shift[from].set(withTiming(-12 * dir, { duration: 140, easing: out }));
    shown[to].set(0);
    shown[to].set(withDelay(80, withTiming(1, { duration: 260, easing: out })));
    shift[to].set(24 * dir);
    shift[to].set(withDelay(80, withTiming(0, { duration: 260, easing: out })));
  };

  const replayStep = (s: Step) => {
    if (s === 0) revealPodium();
    else if (s === 1) race.current?.replay();
    else board.current?.replay();
  };

  const onSegment = (s: Step) => (s === step ? replayStep(s) : void go(s));
  const onNext = () => (step === 2 ? onHome() : void go(step + 1));
  const onBack = () => void go(step - 1);

  const goRef = useRef(go);
  useLayoutEffect(() => {
    goRef.current = go;
    stepRef.current = step;
  });
  const swipe = useMemo(
    () =>
      // The refs are read in the handlers, never during render.
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * RESULTS.swipe.ratio,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) < RESULTS.swipe.distance) return;
          if (Math.abs(g.dx) < Math.abs(g.dy) * RESULTS.swipe.ratio) return;
          void goRef.current(stepRef.current + (g.dx < 0 ? 1 : -1));
        },
      }),
    [],
  );

  const { asking, askToClose, stay, closeResults } = useCloseWarning(onHome);

  // The fireworks would go on unseen under Share.
  const openShare = () => {
    clearTimeout(fireworksTimer.current ?? undefined);
    setFireworks(null);
    onShare();
  };

  const [coverOpen, setCoverOpen] = useState(false);
  const cover = useSharedValue(0);
  const openCover = () => {
    setCoverOpen(true);
    cover.set(0);
    cover.set(withTiming(1, { duration: reduceMotion ? 200 : RESULTS.cover.riseIn }));
  };
  const closeCover = () =>
    cover.set(
      withTiming(0, { duration: RESULTS.cover.out }, (done) => {
        'worklet';
        if (done) scheduleOnRN(setCoverOpen, false);
      }),
    );

  const onStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setStage((s) =>
      s && s.width === Math.round(width) && s.height === Math.round(height)
        ? s
        : { width: Math.round(width), height: Math.round(height) },
    );
  };

  const flyers = useMemo(
    () => view.players.map((p) => ({ ball: p.ball, initial: p.initial, fill: p.fill })),
    [view.players],
  );

  return (
    <Screen testID="results-screen">
      <Fireworks plan={fireworks} holes={holes} />
      <ResultsHeader
        firstStep={step === 0}
        onClose={askToClose}
        onBack={onBack}
        onShare={openShare}
      />
      <GlideView
        style={[
          styles.body,
          {
            paddingTop: headerBottom,
            paddingBottom: insets.bottom,
            paddingHorizontal: theme.layout.screenInset,
          },
        ]}
      >
        <StepTrack step={step} onSegment={onSegment} />
        <View style={styles.stage} onLayout={onStageLayout} {...swipe.panHandlers}>
          <Card shown={shown[0]} shift={shift[0]} current={step === 0}>
            <PodiumCard
              ref={podium}
              view={view.podium}
              headline={view.headline}
              carried={carried[0]}
              reduceMotion={reduceMotion}
              onReplay={revealPodium}
            />
          </Card>
          {stage ? (
            <>
              <Card shown={shown[1]} shift={shift[1]} current={step === 1}>
                <RaceCard
                  ref={race}
                  race={view.race}
                  players={view.players}
                  width={stage.width}
                  stageHeight={stage.height}
                  carried={carried[1]}
                  reduceMotion={reduceMotion}
                />
              </Card>
              <Card shown={shown[2]} shift={shift[2]} current={step === 2}>
                <LeaderboardCard
                  ref={board}
                  view={view.leaderboard}
                  width={stage.width}
                  stageHeight={stage.height}
                  carried={carried[2]}
                  reduceMotion={reduceMotion}
                />
              </Card>
            </>
          ) : null}
        </View>
        <View ref={buttonsRef} style={{ marginTop: RESULTS.buttonTop }}>
          <PrimaryButton label={NEXT_LABELS[step]} onPress={onNext} testID="results-next" />
        </View>
        <TextButton
          label="See full scorecard"
          height={RESULTS.textButtonHeight}
          onPress={openCover}
          style={{ marginTop: RESULTS.textButtonTop }}
        />
      </GlideView>
      <FlyLayer ref={fly} players={flyers} />
      {coverOpen ? (
        <Scorecard game={game} round={round} progress={cover} onClose={closeCover} />
      ) : null}
      <CloseResultsSheet
        open={asking}
        ballsOut={!game.ballsReturned}
        onStay={stay}
        onClose={closeResults}
      />
    </Screen>
  );
}

/** × asks first; going on lets the sheet start down before the screen glides away. */
function useCloseWarning(onClose: () => void) {
  const [asking, setAsking] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(leaveTimer.current ?? undefined), []);
  const askToClose = useCallback(() => setAsking(true), []);
  const stay = useCallback(() => setAsking(false), []);
  const closeResults = useCallback(() => {
    if (leaveTimer.current) return;
    setAsking(false);
    leaveTimer.current = setTimeout(() => {
      leaveTimer.current = null;
      onClose();
    }, RESULTS.closeSheet.leaveAfter);
  }, [onClose]);
  return { asking, askToClose, stay, closeResults };
}

function Card({
  shown,
  shift,
  current,
  children,
}: {
  shown: SharedValue<number>;
  shift: SharedValue<number>;
  current: boolean;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: shift.get() }],
  }));
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={current ? 'box-none' : 'none'}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!current}
    >
      {children}
    </Animated.View>
  );
}

function StepTrack({ step, onSegment }: { step: Step; onSegment: (s: Step) => void }) {
  const T = RESULTS.track;
  return (
    <View style={[styles.track, { height: T.height, gap: T.gap }]}>
      {([0, 1, 2] as const).map((s) => (
        <Segment
          key={s}
          lit={s <= step}
          label={STEP_NAMES[s]}
          current={s === step}
          onPress={() => onSegment(s)}
        />
      ))}
    </View>
  );
}

function Segment({
  lit,
  current,
  label,
  onPress,
}: {
  lit: boolean;
  current: boolean;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const T = RESULTS.track;
  const on = useSharedValue(lit ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(lit ? 1 : 0, { duration: T.fade }));
  }, [T.fade, lit, on]);
  const fill = useAnimatedStyle(() => ({ opacity: on.get() }));
  const bar = { height: T.bar, borderRadius: T.barRadius };
  return (
    <Pressable
      style={styles.segment}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={current ? `${label}, replay` : label}
      accessibilityState={{ selected: current }}
    >
      <View style={[bar, { backgroundColor: T.off }]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, bar, { backgroundColor: theme.colors.text }, fill]}
        />
      </View>
    </Pressable>
  );
}

function Scorecard({
  game,
  round,
  progress,
  onClose,
}: {
  game: GameState;
  round: Round;
  progress: SharedValue<number>;
  onClose: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const headerBottom = useHeaderBottom();
  const scores = useMemo(() => scoresView(game, round), [game, round]);
  const top = headerBottom + scoresLayout.top;
  const metrics = useMemo(
    () =>
      scoreGridMetrics({
        width: width - scoresLayout.inset * 2,
        height: height - insets.bottom - scoresLayout.bottom - top,
        holes: scores.holes,
        players: scores.columns.length,
        layout: scoresLayout,
      }),
    [height, insets.bottom, scores.columns.length, scores.holes, top, width],
  );
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, (progress.get() * RESULTS.cover.riseIn) / RESULTS.cover.fadeIn),
    transform: [{ translateY: (1 - progress.get()) * RESULTS.cover.from }],
  }));
  return (
    <Animated.View style={[styles.cover, style]} accessibilityViewIsModal>
      <Ground />
      <ScreenHeader
        title="Scores"
        left={<RoundIconButton icon="dismiss" label="Close the scorecard" onPress={onClose} />}
      />
      <View
        style={{ position: 'absolute', top, left: scoresLayout.inset, right: scoresLayout.inset }}
      >
        <ScoreGrid
          columns={scores.columns}
          rows={scores.rows}
          metrics={metrics}
          accessibilityLabel={scores.accessibilityLabel}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  track: {
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
    justifyContent: 'center',
  },
  stage: {
    flex: 1,
  },
  // Above the Results header, which is raised over the screen's content.
  cover: {
    ...StyleSheet.absoluteFill,
    zIndex: 4,
  },
});
