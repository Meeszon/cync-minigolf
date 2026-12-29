import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { useBallArt } from '@/components/ball';
import type { BallDialHandle } from '@/components/dial/ball-dial';
import { GlideView, SideGlideView } from '@/components/motion';
import { BottomNav } from '@/components/nav/bottom-nav';
import { NavSwipe } from '@/components/nav/nav-swipe';
import { ScoreGrid } from '@/components/scores/score-grid';
import { scoresView } from '@/components/scores/scores-view';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { Toast, useToast } from '@/components/toast';
import type { BallId, GameState, Round } from '@/domain';
import { useTouchLogState } from '@/monitoring/touch-log';
import { setScoresShown, useRoundPage } from '@/navigation/round-page';
import { useTheme, useVenue } from '@/theme/theme-provider';
import { useVenueFeatures } from '@/venue/use-venue-features';

import type { ScoreFix } from './fix/fix-view';
import { useFixScore } from './fix/use-fix-score';
import { InstructionSheet } from './header/instruction-sheet';
import { RoundHeader } from './header/round-header';
import { HoleInOneLayer, type HoleInOneHandle } from './hole-in-one/hole-in-one-layer';
import { useHoleInOne } from './hole-in-one/use-hole-in-one';
import { HoleView } from './hole/hole-view';
import { useRoundDial } from './hole/use-round-dial';
import { connectionNote } from './round-layout';
import { navLabel, roundView } from './round-view';
import { ScoresLayer } from './scores/scores-layer';
import { useCatchingUp, useReconnectingNote } from './use-connection-note';
import { useCourseNote } from './use-course-note';
import { useMomentStage } from './use-moment-stage';
import { useNavAway } from './use-nav-away';
import { useRoundGeometry } from './use-round-geometry';
import { useRoundHaptics } from './use-round-haptics';
import { useRoundPhase } from './use-round-phase';

export interface RoundScreenProps {
  game: GameState;
  round: Round;
  onGroup: () => void;
  onOrder?: () => void;
  onStats?: () => void;
  onOrderDrink?: () => void;
  strokeCap: number;
  onFix?: (fix: ScoreFix) => Promise<{ ok: boolean }>;
  onFixingChange?: (open: boolean) => void;
  onMomentChange?: (busy: boolean) => void;
  covered?: boolean;
  couponWaits?: boolean;
  you?: BallId | null;
  reconnecting?: boolean;
}

const sendNothing = () => Promise.resolve({ ok: true });

export function RoundScreen({
  game,
  round,
  onGroup,
  onOrder,
  onStats,
  onOrderDrink,
  strokeCap,
  onFix = sendNothing,
  onFixingChange,
  onMomentChange,
  covered = false,
  couponWaits = false,
  you = null,
  reconnecting = false,
}: RoundScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const art = useBallArt();
  const toast = useToast();
  const showToast = toast.show;
  const features = useVenueFeatures();
  const { courses } = useVenue();
  useCourseNote(round, game, courses, showToast);
  const headerBottom = useHeaderBottom();
  const catchingUp = useCatchingUp(reconnecting, game);
  const reconnectingShown = useReconnectingNote(reconnecting);

  const { phase, sheetOpen, openSheet, closeSheet } = useRoundPhase(
    game.status,
    reduceMotion,
    theme.motion,
  );
  const started = phase !== 'wait';
  const live = phase === 'live';

  const scoresOn = useRoundPage((s) => s.scores);
  const showScores = scoresOn && started;
  useEffect(() => () => setScoresShown(false), []);
  const [vsPar, setVsPar] = useState(false);
  const toggleVsPar = useCallback(() => setVsPar((on) => !on), []);

  const onFixFailed = useCallback(
    () => showToast(reconnecting ? copy.connection.fixNotSent : copy.round.fix.failed),
    [copy, reconnecting, showToast],
  );
  const fix = useFixScore({ game, round, cap: strokeCap, onFix, onFailed: onFixFailed });
  const editing = fix.open;
  const { start: startFix, done: closeFix } = fix;
  const toHole = useCallback(() => {
    closeFix();
    setScoresShown(false);
  }, [closeFix]);
  const toScores = useCallback(() => {
    closeFix();
    setScoresShown(true);
  }, [closeFix]);
  const fixHole = useCallback(
    (hole: number) => {
      startFix({ hole, fromScores: true });
      setScoresShown(false);
    },
    [startFix],
  );
  useEffect(() => onFixingChange?.(editing), [editing, onFixingChange]);

  const hio = useHoleInOne({
    game,
    round,
    features,
    couponWaits,
    skipped: showScores || editing || phase !== 'live',
    covered,
    catchingUp,
  });
  useEffect(() => onMomentChange?.(hio.busy), [hio.busy, onMomentChange]);
  const { makingRoom, couponTakeover, navAway, momentsPassed } = useMomentStage(hio.step);
  const momentLayer = useRef<HoleInOneHandle>(null);
  const onOpenFix = useCallback(() => {
    if (couponTakeover) momentLayer.current?.keepPlaying();
    else startFix();
  }, [couponTakeover, startFix]);
  const onTitle = useCallback(() => {
    if (editing) closeFix();
    else onOpenFix();
  }, [closeFix, editing, onOpenFix]);

  const order = useCallback(() => {
    closeFix();
    onOrder?.();
  }, [closeFix, onOrder]);
  const orderDrink = useCallback(() => {
    closeFix();
    onOrderDrink?.();
  }, [closeFix, onOrderDrink]);

  const view = useMemo(() => roundView(hio.shownGame, round), [hio.shownGame, round]);
  const scores = useMemo(
    () => scoresView(game, round, copy.scores, { vsPar }),
    [game, round, vsPar, copy],
  );
  const layout = useRoundGeometry({
    players: round.balls.length,
    scores,
    orderTab: features.order,
  });

  const dial = useRef<BallDialHandle>(null);
  useRoundDial(
    dial,
    {
      phase,
      hole: view.hole,
      live: view.live,
      onTee: view.onTee,
      next: view.next,
      balls: view.balls,
    },
    theme.motion,
  );

  useRoundHaptics(
    { phase, hole: view.hole, live: view.live, onTee: view.onTee },
    you,
    showScores || editing || covered || catchingUp,
    theme.motion,
  );

  const navStyle = useNavAway(navAway, covered);
  const tabs = {
    onCentre: toHole,
    onOrder: onOrder ? order : undefined,
    onStats,
    onScores: started ? toScores : undefined,
  };
  const free = !(editing || hio.busy || navAway || covered);
  const swipe = { ...tabs, started, enabled: free };
  const { busy } = hio;
  useTouchLogState({ phase, free, editing, busy, navAway, covered, showScores, sheetOpen });

  return (
    <Screen testID="round-screen">
      <RoundHeader
        fix={fix}
        hole={view.hole}
        live={live}
        showScores={showScores}
        vsPar={vsPar}
        onVsPar={toggleVsPar}
        onTitle={onTitle}
        onGroup={onGroup}
        onHelp={openSheet}
        onOpenFix={onOpenFix}
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <NavSwipe {...swipe} log="hole" shown={!showScores}>
          <SideGlideView
            place={showScores ? -1 : 0}
            hidden={covered}
            style={StyleSheet.absoluteFill}
          >
            <HoleView
              dial={dial}
              art={art}
              round={round}
              view={view}
              geometry={layout.geometry}
              canvasBottom={layout.canvasBottom}
              listBottom={layout.listBottom}
              phase={phase}
              fix={fix}
              makingRoom={makingRoom}
              momentsPassed={momentsPassed}
              couponTakeover={couponTakeover}
              spinnable={free && !showScores}
            />
          </SideGlideView>
        </NavSwipe>
        <NavSwipe
          {...swipe}
          active="scores"
          log="scores"
          shown={showScores}
          sidewaysScroll={layout.gridMetrics.scrolls}
        >
          <ScoresLayer shown={showScores} hidden={covered} top={layout.scoresTop}>
            <ScoreGrid
              columns={scores.columns}
              rows={scores.rows}
              metrics={layout.gridMetrics}
              accessibilityLabel={scores.accessibilityLabel}
              onRowPress={fixHole}
              rowHint={copy.round.rowHint}
            />
          </ScoresLayer>
        </NavSwipe>
      </GlideView>

      <Toast message={toast.message} bottom={layout.toastBottom} />
      <Toast
        message={reconnectingShown ? copy.connection.reconnecting : null}
        top={headerBottom + connectionNote.top}
      />

      <BottomNav
        style={navStyle}
        inert={couponTakeover}
        orderBadge={hio.badge}
        active={showScores ? 'scores' : undefined}
        {...tabs}
        centre={{
          kind: 'round',
          hole: view.hole,
          holes: view.holes,
          started,
          label: showScores || editing ? copy.round.backToHole(view.hole) : navLabel(view),
          onPress: editing ? closeFix : undefined,
        }}
      />

      <HoleInOneLayer
        handle={momentLayer}
        moment={hio.moment}
        dial={dial}
        art={art}
        layout={layout.momentLayout}
        roundOver={game.status === 'ended'}
        onStep={hio.onStep}
        onOrder={features.order ? orderDrink : undefined}
        covered={covered}
      />

      <InstructionSheet open={sheetOpen} onClose={closeSheet} />
    </Screen>
  );
}
