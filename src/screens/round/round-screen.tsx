import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type EntryAnimationsValues,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBallArt } from '@/components/ball';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { BallDial, type BallDialHandle, type DialBall } from '@/components/dial/ball-dial';
import { DialCircle } from '@/components/dial/dial-circle';
import { Icon } from '@/components/icon';
import {
  bezier,
  evenWhenReduced,
  FadeSwapView,
  GlideView,
  useGlideSwap,
} from '@/components/motion';
import { BottomNav } from '@/components/nav/bottom-nav';
import { RankList } from '@/components/ranking/rank-list';
import { ScoreGrid } from '@/components/scores/score-grid';
import { ScoreStepper } from '@/components/scores/score-stepper';
import { scoreGridMetrics } from '@/components/scores/score-grid-layout';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import { Toast, useToast } from '@/components/toast';
import { colorsOf, type GameState, type Round } from '@/domain';
import { HoleInOneLayer } from '@/screens/hole-in-one/hole-in-one-layer';
import type { MomentLayout } from '@/screens/hole-in-one/moment-plan';
import { useHoleInOne, type MomentStep } from '@/screens/hole-in-one/use-hole-in-one';
import { useTheme } from '@/theme/theme-provider';
import { motion } from '@/theme/tokens';
import { useVenueFeatures } from '@/venue/venue-store';

import { FIX_COPY, FixIntro } from './fix-intro';
import type { FixCell, ScoreFix } from './fix-view';
import { InstructionSheet } from './instruction-sheet';
import { roundGeometry } from './round-layout';
import { navLabel, roundView, type RoundView } from './round-view';
import { scoresView } from './scores-view';
import { TeeCircle } from './tee-circle';
import { useFixScore } from './use-fix-score';
import { useRoundDial } from './use-round-dial';
import { useRoundPhase } from './use-round-phase';

export const ROUND_COPY = {
  wait: 'Place your golf ball in the\nwhite circle to start the round.',
  cue: 'To putt',
  players: 'Players',
  strokes: 'Strokes',
  group: 'Your group',
  fixScore: 'Fix a score',
  info: 'Watch how it works',
  scores: 'Scores',
} as const;

interface RoundScreenProps {
  game: GameState;
  round: Round;
  /** The Your group button. */
  onGroup: () => void;
  /** The venue's stroke cap: a fixed score goes no higher. */
  strokeCap: number;
  /** Fix a score's Done: sends one fixed score through the round service. */
  onFix?: (fix: ScoreFix) => Promise<{ ok: boolean }>;
  /** Fix a score opened or closed (Results waits while it is open). */
  onFixingChange?: (open: boolean) => void;
  /** A hole in one's moment started or ended (Results waits for it). */
  onMomentChange?: (busy: boolean) => void;
  /**
   * A page is over this screen (Your group during the round): the round goes on underneath, and
   * a hole in one's moment is skipped, as on Scores (CONTEXT: it plays only on the hole view).
   */
  covered?: boolean;
}

const sendNothing = () => Promise.resolve({ ok: true });

/**
 * Round not started and In round: one screen on one ground (the walkthrough's Scr_ns). Before the
 * round the tee circle waits on the dial, with a line under it and the instruction sheet; when the
 * round starts the first ball rolls onto the tee and the list comes in. In the round the live ball
 * sits at twelve o'clock with its putt count printed on it, the others wait round the dial out of
 * sight; when the turn passes they all roll one place on, and the highlight in the list glides to
 * the next player. Everything shown comes from the game state (see docs/screens/in-round.md).
 */
export function RoundScreen({
  game,
  round,
  onGroup,
  strokeCap,
  onFix = sendNothing,
  onFixingChange,
  onMomentChange,
  covered = false,
}: RoundScreenProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const art = useBallArt();
  const toast = useToast();
  const showToast = toast.show;
  const features = useVenueFeatures();

  const { phase, flash, sheetOpen, openSheet, closeSheet, infoShown } = useRoundPhase(
    game.status,
    reduceMotion,
    theme.motion,
  );
  const waiting = phase === 'wait';
  const started = !waiting;
  const live = phase === 'live';

  // Hole ⇄ Scores: the header title and the nav ring swap them once the round is on.
  const [scoresOn, setScoresOn] = useState(false);
  const showScores = scoresOn && started;
  const toggleScores = useCallback(() => setScoresOn((on) => !on), []);

  // Fix a score: on the hole view (the walkthrough's edit view). From Scores the pen glides back to
  // the hole, which comes in already showing the editor.
  const onFixFailed = useCallback(() => showToast(FIX_COPY.failed), [showToast]);
  const fix = useFixScore({ game, round, cap: strokeCap, onFix, onFailed: onFixFailed });
  const editing = fix.open;
  const startFix = fix.start;
  const openFix = useCallback(() => {
    startFix(showScores);
    setScoresOn(false);
  }, [showScores, startFix]);
  useEffect(() => onFixingChange?.(editing), [editing, onFixingChange]);

  // Hole in one (docs/screens/hole-in-one.md): plays on the hole view only. Scores, Fix a score
  // and Your group over the round skip it (CONTEXT: on Scores only the white tile shows it).
  const hio = useHoleInOne({
    game,
    round,
    features,
    skipped: showScores || editing || covered || phase !== 'live',
  });
  useEffect(() => onMomentChange?.(hio.busy), [hio.busy, onMomentChange]);
  // The name and the dial line make room until the turn passes; the coupon dims the list and
  // sends the nav down while it is up.
  const quiet = hio.step !== null && hio.step !== 'passed';
  const takeover = hio.step === 'coupon' || hio.step === 'wait';
  // Each pass brings the label back in, even for the same player.
  const passes = usePasses(hio.step);

  // Everything the hole view shows comes from the game as the moment holds it.
  const view = useMemo(() => roundView(hio.shownGame, round), [hio.shownGame, round]);

  const geometry = useMemo(
    () =>
      roundGeometry({
        width,
        height,
        headerBottom,
        navTop: height - insets.bottom - theme.round.navHeight,
        players: round.balls.length,
        layout: theme.round,
        fix: theme.fix,
      }),
    [headerBottom, height, insets.bottom, round.balls.length, theme.fix, theme.round, width],
  );

  // The dial: its balls, and what it is to do as the game goes on (dial-plan.ts).
  const dial = useRef<BallDialHandle>(null);
  useRoundDial(
    dial,
    { phase, hole: view.hole, live: view.live, next: view.next, balls: view.balls },
    theme.motion,
  );
  // The seats and colours are fixed for a round.
  const dialBalls = useMemo<DialBall[]>(
    () => round.balls.map((b, seat) => ({ seat, color: colorsOf(b.colorName).print })),
    [round],
  );
  const dialGeometry = useMemo(
    () => ({ cx: geometry.cx, cy: geometry.cy, radius: geometry.radius, size: geometry.ballSize }),
    [geometry],
  );

  const navTop = height - insets.bottom - theme.round.navHeight;

  const momentLayout = useMemo<MomentLayout>(() => {
    const inset = theme.layout.screenInset;
    // The Order tab's middle (the coupon drops into it); without Order, the ring's.
    const side = (width - inset * 2 - theme.round.navCentreColumn) / 2;
    return {
      ballX: geometry.cx,
      ballY: geometry.spotY,
      radius: geometry.ballSize / 2,
      couponY: insets.top + theme.holeInOne.couponCentre,
      orderX: features.order ? inset + side / 2 : width / 2,
      orderY: height - insets.bottom - theme.round.navHeight / 2,
    };
  }, [
    features.order,
    geometry,
    height,
    insets.bottom,
    insets.top,
    theme.holeInOne.couponCentre,
    theme.layout.screenInset,
    theme.round,
    width,
  ]);

  const scores = useMemo(() => scoresView(game, round), [game, round]);
  const scoresTop = headerBottom + theme.scores.top;
  const gridMetrics = useMemo(
    () =>
      scoreGridMetrics({
        width: width - theme.scores.inset * 2,
        height: Math.min(height, navTop) - theme.scores.bottom - scoresTop,
        holes: scores.holes,
        players: scores.columns.length,
        layout: theme.scores,
      }),
    [height, navTop, scores.columns.length, scores.holes, scoresTop, theme.scores, width],
  );
  const navAway = useNavAway(takeover);
  const switchLabel = showScores
    ? `Scores, show hole ${view.hole}`
    : `Hole ${view.hole}, show scores`;

  return (
    <Screen testID="round-screen">
      {/* OPEN: Not started header. The walkthrough's buttons: Your group, and Fix a score. */}
      <ScreenHeader
        left={
          <HeaderSwap
            editing={editing}
            reading={<RoundIconButton icon="group" label={ROUND_COPY.group} onPress={onGroup} />}
            editor={<RoundIconButton icon="close" label={FIX_COPY.cancel} onPress={fix.cancel} />}
          />
        }
        title={`Hole ${editing ? fix.view.hole : view.hole}`}
        titleKey="hole"
        // The chevron shows once the round is on; then the title swaps Hole N ⇄ Scores.
        chevron={started}
        altTitle={ROUND_COPY.scores}
        showAlt={showScores}
        onTitlePress={started ? toggleScores : undefined}
        titleAccessibilityLabel={switchLabel}
        stepper={{
          shown: editing,
          canPrevious: fix.view.canPrevious,
          canNext: fix.view.canNext,
          onPrevious: () => fix.step(-1),
          onNext: () => fix.step(1),
          previousLabel: FIX_COPY.previous,
          nextLabel: FIX_COPY.next,
        }}
        // The pen shows once the ball is on the tee (the walkthrough's edReady).
        right={
          <HeaderSwap
            editing={editing}
            reading={
              <View style={{ opacity: live ? 1 : 0 }} pointerEvents={live ? 'auto' : 'none'}>
                <RoundIconButton
                  icon="fixScore"
                  label={ROUND_COPY.fixScore}
                  disabled={!live}
                  onPress={openFix}
                />
              </View>
            }
            editor={
              <RoundIconButton
                icon="check"
                variant="white"
                label={FIX_COPY.done}
                onPress={fix.done}
              />
            }
          />
        }
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <HoleView shown={!showScores}>
          {/* The dial and its label fade out while Fix a score is open (and keep up meanwhile). */}
          <FadeSwapView
            shown={!editing}
            instant={fix.instant}
            pointerEvents="box-none"
            style={StyleSheet.absoluteFill}
          >
            <DialCircle
              cx={geometry.cx}
              cy={geometry.cy}
              radius={geometry.radius}
              gap={phase === 'live' ? 0 : theme.round.dialGap}
              hidden={quiet}
            />
            <BallDial
              ref={dial}
              art={art}
              balls={dialBalls}
              geometry={dialGeometry}
              // Balls only ever show above the list; the canvas stops at the hole block's bottom.
              style={{ bottom: height - geometry.blockBottom }}
            />
            {phase !== 'live' ? (
              <TeeCircle
                x={geometry.cx}
                y={geometry.spotY}
                scale={geometry.scale}
                landing={flash}
              />
            ) : null}
            <LiveBall view={view} geometry={geometry} />
            <LiveLabel
              name={view.liveName}
              live={view.live}
              top={geometry.labelTop}
              firstDelay={theme.motion.start.label}
              landing={phase === 'landing'}
              quiet={quiet}
              passes={passes}
            />
          </FadeSwapView>
          <WaitText waiting={waiting} top={geometry.waitTextTop} />
          <InfoButton shown={infoShown} x={geometry.cx} y={geometry.spotY} onPress={openSheet} />
          <FixIntro
            shown={editing}
            instant={fix.instant}
            top={geometry.introTop}
            bottom={geometry.introBottom}
            hole={fix.view.hole}
            canUndo={fix.view.canUndo}
            hint={fix.view.hint}
            onUndo={fix.undo}
          />
          <Dimmed dimmed={takeover}>
            <PlayerList
              view={view}
              phase={phase}
              bottom={height - geometry.listBottom}
              editing={editing}
              editInstant={fix.instant}
              cells={fix.view.cells}
              onStep={fix.bump}
            />
          </Dimmed>
        </HoleView>
        <ScoresLayer shown={showScores} top={scoresTop}>
          <ScoreGrid
            columns={scores.columns}
            rows={scores.rows}
            metrics={gridMetrics}
            accessibilityLabel={scores.accessibilityLabel}
          />
        </ScoresLayer>
      </GlideView>

      <Toast message={toast.message} bottom={height - navTop + theme.spacing.md} />

      <BottomNav
        style={navAway}
        inert={takeover}
        orderBadge={hio.badge}
        centre={{
          kind: 'round',
          hole: view.hole,
          holes: view.holes,
          started,
          label: started ? switchLabel : navLabel(view),
          filled: showScores,
          // While a score is being fixed the ring is not a switch (the walkthrough's toggle).
          onPress: started && !editing ? toggleScores : undefined,
        }}
      />

      <HoleInOneLayer
        moment={hio.moment}
        dial={dial}
        art={art}
        layout={momentLayout}
        roundOver={game.status === 'ended'}
        onStep={hio.onStep}
      />

      <InstructionSheet open={sheetOpen} onClose={closeSheet} />
    </Screen>
  );
}

/**
 * A header button and the one Fix a score puts in its place (Your group ⇄ ×, the pen ⇄ ✓), in one
 * spot: the one going fades out (200 ms), the other in (280 ms from 60), so the spot is never
 * empty and nothing moves.
 */
function HeaderSwap({
  editing,
  reading,
  editor,
}: {
  editing: boolean;
  reading: ReactNode;
  editor: ReactNode;
}) {
  return (
    <View>
      <FadeSwapView shown={!editing}>{reading}</FadeSwapView>
      <FadeSwapView shown={editing} late style={StyleSheet.absoluteFill}>
        {editor}
      </FadeSwapView>
    </View>
  );
}

/**
 * The hole (the dial, the label, the list): glides out 12 up as Scores comes in, and back in from
 * 24 above as it goes (the walkthrough's glideView, the Glide's own timings). It stays mounted and
 * keeps up with the game while hidden, so it is there the moment it comes back.
 */
function HoleView({ shown, children }: { shown: boolean; children: ReactNode }) {
  const style = useGlideSwap(shown, shown ? -1 : 1);
  return (
    <Animated.View
      pointerEvents={shown ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[StyleSheet.absoluteFill, style]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Scores' card under the header: in from 24 below (260 ms from 80) as the hole goes, out 12 down
 * going back. Mounted from the start (hidden), so the first swap has nothing to build.
 */
function ScoresLayer({
  shown,
  top,
  children,
}: {
  shown: boolean;
  top: number;
  children: ReactNode;
}) {
  const theme = useTheme();
  const style = useGlideSwap(shown, shown ? 1 : -1);
  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.absolute, { top, left: theme.scores.inset, right: theme.scores.inset }, style]}
    >
      {children}
    </Animated.View>
  );
}

/** What VoiceOver reads for the ball on the tee. */
const LiveBall = memo(function LiveBall({
  view,
  geometry,
}: {
  view: RoundView;
  geometry: ReturnType<typeof roundGeometry>;
}) {
  if (!view.live || !view.liveName) return null;
  const size = geometry.ballSize;
  const strokes = `${view.liveStrokes} ${view.liveStrokes === 1 ? 'stroke' : 'strokes'}`;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${view.liveName} to putt, ${strokes} on hole ${view.hole}`}
      style={[
        styles.absolute,
        { left: geometry.cx - size / 2, top: geometry.spotY - size / 2, width: size, height: size },
      ]}
    />
  );
});

/** In from 4 px below, after `delay`, ease-out (the walkthrough's lblA / lblB / lblL). */
function labelIn(delay: number, duration: number, from: number) {
  const easing = bezier(motion.cssEaseOut);
  return (_values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: from }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration, easing })),
        transform: [{ translateY: withDelay(delay, withTiming(0, { duration, easing })) }],
      },
    };
  };
}

/**
 * The live player's name and "TO PUTT" under the ball. On each turn the old name goes at once and
 * the new one comes in from 4 px below (360 ms after 240 ms); the first one, as the round starts,
 * at 820 ms over 420 ms. A screen that comes in with the round on shows it at once.
 */
const LiveLabel = memo(function LiveLabel({
  name,
  live,
  top,
  firstDelay,
  landing,
  quiet,
  passes,
}: {
  name: string | null;
  live: string | null;
  top: number;
  firstDelay: number;
  landing: boolean;
  /** A hole in one plays: the label fades and drops 6 until the turn passes. */
  quiet: boolean;
  /** Hole in one moments passed: the label comes in again after each, even for the same player. */
  passes: number;
}) {
  const theme = useTheme();
  const { turnLabel, start } = theme.motion;
  const awayStyle = useQuiet(quiet);
  // How many players have had the turn while this screen is up.
  const [turns, setTurns] = useState({ live, count: live ? 1 : 0 });
  if (turns.live !== live) setTurns({ live, count: turns.count + (live ? 1 : 0) });
  const [mountedLive] = useState(live !== null);
  const entering =
    landing && turns.count <= 1
      ? labelIn(firstDelay, start.labelDuration, turnLabel.from)
      : labelIn(turnLabel.delay, turnLabel.duration, turnLabel.from);
  if (!live || name === null) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.absolute,
        styles.label,
        { top, paddingHorizontal: theme.layout.screenInset },
        awayStyle,
      ]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <LayoutAnimationConfig skipEntering={mountedLive && passes === 0}>
        <Animated.View key={`${live}:${passes}`} entering={entering} style={styles.labelInner}>
          <ThemedText variant="title" numberOfLines={1} style={styles.centre}>
            {name}
          </ThemedText>
          <ThemedText variant="cue" style={[styles.centre, { marginTop: theme.round.labelCueGap }]}>
            {ROUND_COPY.cue}
          </ThemedText>
        </Animated.View>
      </LayoutAnimationConfig>
    </Animated.View>
  );
});

/**
 * The label making room for a hole in one: out over 220 ms ease-out, down 6 over 360 ms on `out`
 * (Reduce Motion: only the fade). It is back at once as the turn passes, when the next name comes
 * in on its own (from 4 below, 240 ms on).
 */
function useQuiet(quiet: boolean) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const away = useSharedValue(quiet ? 1 : 0);
  const drop = useSharedValue(quiet ? 1 : 0);
  useEffect(() => {
    const { holeInOne, cssEaseOut, easing, reducedFade } = theme.motion;
    if (!quiet) {
      away.set(0);
      drop.set(0);
      return;
    }
    away.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : holeInOne.labelFade,
        easing: bezier(cssEaseOut),
      }),
    );
    drop.set(
      reduceMotion
        ? 0
        : withTiming(1, {
            ...evenWhenReduced,
            duration: holeInOne.labelSlide,
            easing: bezier(easing.out),
          }),
    );
  }, [away, drop, quiet, reduceMotion, theme.motion]);
  return useAnimatedStyle(() => ({
    opacity: 1 - away.get(),
    transform: [{ translateY: drop.get() * theme.motion.holeInOne.labelDrop }],
  }));
}

/** How many hole in one moments have passed the turn on while this screen is up. */
function usePasses(step: MomentStep | null): number {
  const [passes, setPasses] = useState({ step, count: 0 });
  if (passes.step !== step) {
    setPasses({ step, count: passes.count + (step === 'passed' ? 1 : 0) });
  }
  return passes.count;
}

/**
 * The coupon's takeover sends the nav down 48 and fades it (420 ms on `out`, 240 ms ease-out), and
 * brings it back the same way; under Reduce Motion it only fades.
 */
function useNavAway(away: boolean) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const fade = useSharedValue(away ? 1 : 0);
  const slide = useSharedValue(away ? 1 : 0);
  useEffect(() => {
    const { holeInOne, cssEaseOut, easing, reducedFade } = theme.motion;
    fade.set(
      withTiming(away ? 1 : 0, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : holeInOne.navFade,
        easing: bezier(cssEaseOut),
      }),
    );
    slide.set(
      reduceMotion
        ? 0
        : withTiming(away ? 1 : 0, {
            ...evenWhenReduced,
            duration: holeInOne.navSlide,
            easing: bezier(easing.out),
          }),
    );
  }, [away, fade, reduceMotion, slide, theme.motion]);
  return useAnimatedStyle(() => ({
    opacity: 1 - fade.get(),
    transform: [{ translateY: slide.get() * theme.motion.holeInOne.navAway }],
  }));
}

/** The list dims to 30% under the coupon (300 ms ease-out), and back. */
function Dimmed({ dimmed, children }: { dimmed: boolean; children: ReactNode }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(dimmed ? theme.motion.holeInOne.listDim : 1);
  useEffect(() => {
    const { holeInOne, cssEaseOut, reducedFade } = theme.motion;
    opacity.set(
      withTiming(dimmed ? holeInOne.listDim : 1, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : holeInOne.listFade,
        easing: bezier(cssEaseOut),
      }),
    );
  }, [dimmed, opacity, reduceMotion, theme.motion]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

/** "Place your golf ball in the white circle…": fades out (260 ms) and drops 8 (360 ms). */
const WaitText = memo(function WaitText({ waiting, top }: { waiting: boolean; top: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(waiting ? 1 : 0);
  const drop = useSharedValue(waiting ? 0 : 1);
  useEffect(() => {
    const { start, reducedFade, cssEase, easing } = theme.motion;
    shown.set(
      withTiming(waiting ? 1 : 0, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : start.textFade,
        easing: bezier(cssEase),
      }),
    );
    if (reduceMotion) drop.set(0);
    else
      drop.set(
        withTiming(waiting ? 0 : 1, {
          ...evenWhenReduced,
          duration: start.textSlide,
          easing: bezier(easing.out),
        }),
      );
  }, [drop, reduceMotion, shown, theme.motion, waiting]);
  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: drop.get() * theme.motion.start.textDrop }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!waiting}
      importantForAccessibility={waiting ? 'auto' : 'no-hide-descendants'}
      style={[styles.absolute, styles.label, { top }, style]}
    >
      <ThemedText variant="lead" accessibilityRole="text" style={styles.centre}>
        {ROUND_COPY.wait}
      </ThemedText>
    </Animated.View>
  );
});

/** The (i) in the tee circle: brings the instruction video back. */
const InfoButton = memo(function InfoButton({
  shown,
  x,
  y,
  onPress,
}: {
  shown: boolean;
  x: number;
  y: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { info, easing, cssEaseOut, reducedFade } = theme.motion;
  const opacity = useSharedValue(0);
  const lift = useSharedValue(0);
  useEffect(() => {
    if (shown) {
      opacity.set(
        withDelay(
          reduceMotion ? 0 : info.delay,
          withTiming(1, {
            ...evenWhenReduced,
            duration: reduceMotion ? reducedFade : info.fade,
            easing: bezier(cssEaseOut),
          }),
        ),
      );
      lift.set(
        reduceMotion
          ? 1
          : withDelay(
              info.delay,
              withTiming(1, {
                ...evenWhenReduced,
                duration: info.slide,
                easing: bezier(easing.sheet),
              }),
            ),
      );
    } else {
      opacity.set(
        withTiming(0, { ...evenWhenReduced, duration: info.out, easing: bezier(cssEaseOut) }),
      );
      lift.set(
        reduceMotion
          ? 1
          : withTiming(0, { ...evenWhenReduced, duration: info.out, easing: bezier(cssEaseOut) }),
      );
    }
  }, [cssEaseOut, easing.sheet, info, lift, opacity, reduceMotion, reducedFade, shown]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [
      { translateY: (1 - lift.get()) * info.from },
      { scale: info.scale + (1 - info.scale) * lift.get() },
    ],
  }));
  const size = theme.round.infoButton;
  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.absolute, { left: x - size / 2, top: y - size / 2 }, style]}
    >
      <PressableScale
        press="round"
        accessibilityRole="button"
        accessibilityLabel={ROUND_COPY.info}
        onPress={onPress}
        style={[styles.info, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <Icon name="info" size={theme.round.infoIcon} color={theme.colors.text} />
      </PressableScale>
    </Animated.View>
  );
});

/**
 * The players in turn order, with the highlight on whoever's turn it is. Hidden before the round;
 * as it starts it comes in at 840 ms (opacity 420 ms, up from 24 over 560 ms).
 */
const PlayerList = memo(function PlayerList({
  view,
  phase,
  bottom,
  editing,
  editInstant,
  cells,
  onStep,
}: {
  view: RoundView;
  phase: 'wait' | 'landing' | 'live';
  bottom: number;
  /** Fix a score: each row's stepper in place of its count. */
  editing: boolean;
  editInstant: boolean;
  cells: readonly FixCell[];
  onStep: (ball: string, delta: -1 | 1) => void;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { start, reducedFade, cssEase, easing } = theme.motion;
  const visible = phase !== 'wait';
  const opacity = useSharedValue(visible ? 1 : 0);
  const rise = useSharedValue(visible ? 0 : start.listFrom);
  useEffect(() => {
    if (!visible) {
      opacity.set(0);
      rise.set(start.listFrom);
      return;
    }
    if (opacity.get() === 1) return;
    // From the moment the ball starts rolling (the walkthrough's `land`, 40 ms after the tee).
    const delay = reduceMotion ? 0 : start.roll + start.list;
    opacity.set(
      withDelay(
        delay,
        withTiming(1, {
          ...evenWhenReduced,
          duration: reduceMotion ? reducedFade : start.listFade,
          easing: bezier(cssEase),
        }),
      ),
    );
    rise.set(
      reduceMotion
        ? 0
        : withDelay(
            delay,
            withTiming(0, {
              ...evenWhenReduced,
              duration: start.listSlide,
              easing: bezier(easing.out),
            }),
          ),
    );
  }, [cssEase, easing.out, opacity, reduceMotion, reducedFade, rise, start, visible]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: rise.get() }],
  }));
  // The steppers stay in the rows (hidden) once the round is on, so they can fade both ways.
  // While fixing, nobody is to putt here: no bold name, no dimmed row (the walkthrough's edRow).
  const rows = useMemo(() => {
    if (phase === 'wait') return view.rows;
    const byBall = new Map(cells.map((cell) => [cell.ball, cell]));
    return view.rows.map((row) => {
      const cell = byBall.get(row.key);
      const editor = cell ? (
        <ScoreStepper
          strokes={cell.strokes}
          value={cell.value}
          min={cell.limits.min}
          max={cell.limits.max}
          editable={cell.limits.editable}
          changed={cell.changed}
          onStep={(delta) => onStep(cell.ball, delta)}
          accessibilityLabel={cell.accessibilityLabel}
          name={cell.name}
        />
      ) : undefined;
      return editing ? { ...row, done: false, bold: false, editor } : { ...row, editor };
    });
  }, [cells, editing, onStep, phase, view.rows]);
  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.absolute,
        { left: theme.layout.screenInset, right: theme.layout.screenInset, bottom },
        style,
      ]}
    >
      <RankList
        title={ROUND_COPY.players}
        column={ROUND_COPY.strokes}
        rows={rows}
        active={visible ? view.activeRow : null}
        editing={editing}
        editInstant={editInstant}
        accessibilityLabel={
          view.status === 'notStarted'
            ? 'Players, round not started'
            : `Players on hole ${view.hole}`
        }
      />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  label: {
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  labelInner: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  centre: {
    textAlign: 'center',
  },
  info: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
