import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useBallArt } from '@/components/ball';
import type { BallDialHandle } from '@/components/dial/ball-dial';
import { GlideView } from '@/components/motion';
import { BottomNav } from '@/components/nav/bottom-nav';
import { ScoreGrid } from '@/components/scores/score-grid';
import { Screen } from '@/components/screen/screen';
import { Toast, useToast } from '@/components/toast';
import type { GameState, Round } from '@/domain';
import { HoleInOneLayer } from '@/screens/hole-in-one/hole-in-one-layer';
import { useHoleInOne } from '@/screens/hole-in-one/use-hole-in-one';
import { useTheme } from '@/theme/theme-provider';
import { useVenueFeatures } from '@/venue/venue-store';

import { FIX_COPY } from './fix-intro';
import type { ScoreFix } from './fix-view';
import { HoleView } from './hole-view';
import { InstructionSheet } from './instruction-sheet';
import { RoundHeader } from './round-header';
import { navLabel, roundView } from './round-view';
import { ScoresLayer } from './scores-layer';
import { scoresView } from './scores-view';
import { useFixScore } from './use-fix-score';
import { useMomentStage } from './use-moment-stage';
import { useNavAway } from './use-nav-away';
import { useRoundDial } from './use-round-dial';
import { useRoundGeometry } from './use-round-geometry';
import { useRoundPhase } from './use-round-phase';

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
  const art = useBallArt();
  const toast = useToast();
  const showToast = toast.show;
  const features = useVenueFeatures();

  const { phase, flash, sheetOpen, openSheet, closeSheet, infoShown } = useRoundPhase(
    game.status,
    reduceMotion,
    theme.motion,
  );
  const started = phase !== 'wait';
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
  const { makingRoom, couponTakeover, momentsPassed } = useMomentStage(hio.step);

  // Everything the hole view shows comes from the game as the moment holds it.
  const view = useMemo(() => roundView(hio.shownGame, round), [hio.shownGame, round]);
  const scores = useMemo(() => scoresView(game, round), [game, round]);
  const layout = useRoundGeometry({
    players: round.balls.length,
    scores,
    orderTab: features.order,
  });

  // The dial: what it is to do as the game goes on (dial-plan.ts).
  const dial = useRef<BallDialHandle>(null);
  useRoundDial(
    dial,
    { phase, hole: view.hole, live: view.live, next: view.next, balls: view.balls },
    theme.motion,
  );

  const navAway = useNavAway(couponTakeover);
  const switchLabel = showScores
    ? `Scores, show hole ${view.hole}`
    : `Hole ${view.hole}, show scores`;

  return (
    <Screen testID="round-screen">
      <RoundHeader
        fix={fix}
        hole={view.hole}
        started={started}
        live={live}
        showScores={showScores}
        switchLabel={switchLabel}
        onToggleScores={toggleScores}
        onGroup={onGroup}
        onOpenFix={openFix}
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <HoleView
          shown={!showScores}
          dial={dial}
          art={art}
          round={round}
          view={view}
          geometry={layout.geometry}
          canvasBottom={layout.canvasBottom}
          listBottom={layout.listBottom}
          phase={phase}
          flash={flash}
          infoShown={infoShown}
          onInfo={openSheet}
          fix={fix}
          makingRoom={makingRoom}
          momentsPassed={momentsPassed}
          couponTakeover={couponTakeover}
        />
        <ScoresLayer shown={showScores} top={layout.scoresTop}>
          <ScoreGrid
            columns={scores.columns}
            rows={scores.rows}
            metrics={layout.gridMetrics}
            accessibilityLabel={scores.accessibilityLabel}
          />
        </ScoresLayer>
      </GlideView>

      <Toast message={toast.message} bottom={layout.toastBottom} />

      <BottomNav
        style={navAway}
        inert={couponTakeover}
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
        layout={layout.momentLayout}
        roundOver={game.status === 'ended'}
        onStep={hio.onStep}
      />

      <InstructionSheet open={sheetOpen} onClose={closeSheet} />
    </Screen>
  );
}
