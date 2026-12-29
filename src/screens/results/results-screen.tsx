import { useMemo, useRef } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions, type HostInstance } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { TextButton } from '@/components/buttons/text-button';
import { GlideView } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { resultsPlayers, type BallId, type GameState, type Round, type ScoreField } from '@/domain';
import { useTheme } from '@/theme/theme-provider';
import { maxFontScale } from '@/theme/typography';

import { Fireworks } from './fireworks/fireworks';
import { useResultsFireworks } from './fireworks/use-results-fireworks';
import { CloseResultsSheet } from './header/close-results-sheet';
import { ResultsHeader } from './header/results-header';
import { useCloseWarning } from './header/use-close-warning';
import { LeaderboardCard, type LeaderboardCardHandle } from './leaderboard/leaderboard-card';
import { PodiumCard, type PodiumCardHandle } from './podium/podium-card';
import { fitFor } from './podium/podium-view';
import { RaceCard, type RaceCardHandle } from './race/race-card';
import { RESULTS } from './results-layout';
import { resultsView } from './results-view';
import { ScorecardCover } from './scorecard/scorecard-cover';
import { useScorecardCover } from './scorecard/use-scorecard-cover';
import { FlyLayer, type FlyLayerHandle } from './steps/carry';
import { StepCard } from './steps/step-card';
import { StepTrack, type Step } from './steps/step-track';
import { useResultsStage } from './steps/use-results-stage';
import { useResultsSteps } from './steps/use-results-steps';
import { useStepSwipe } from './steps/use-step-swipe';

const HEADING_HEIGHT = 34;
// On the web the browser's own back swipe starts in the side margins.
const SWIPES_FROM_EDGES = Platform.OS !== 'web';

export interface ResultsScreenProps {
  game: GameState;
  round: Round;
  you: BallId | null;
  field: ScoreField | null;
  fieldFailed: boolean;
  onRetryField: () => void;
  onHome: () => void;
  onShare: () => void;
}

export function ResultsScreen({
  game,
  round,
  you,
  field,
  fieldFailed,
  onRetryField,
  onHome,
  onShare,
}: ResultsScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const headerBottom = useHeaderBottom();
  const reduceMotion = useReducedMotion();

  const { stage, height: stageHeight, onStageLayout } = useResultsStage();
  const players = useMemo(() => resultsPlayers(game, round, you), [game, round, you]);
  const textScale = Math.min(maxFontScale, useWindowDimensions().fontScale);
  const fit = fitFor(players, HEADING_HEIGHT, stageHeight, textScale);
  const view = useMemo(
    () => resultsView(game, round, { you, field, podiumFit: fit }),
    [field, fit, game, round, you],
  );
  const yourFlag = view.leaderboard?.flags.find((f) => f.players.some((p) => p.you));

  const podiumRef = useRef<PodiumCardHandle>(null);
  const raceRef = useRef<RaceCardHandle>(null);
  const boardRef = useRef<LeaderboardCardHandle>(null);
  const flyRef = useRef<FlyLayerHandle>(null);
  const buttonRef = useRef<HostInstance>(null);

  const fireworks = useResultsFireworks(podiumRef, buttonRef);
  const {
    step,
    hush,
    turn,
    pick,
    revealPodium,
    carried,
    shown,
    shift,
    stepHold,
    stageRef,
    cardRefs,
  } = useResultsSteps({
    podiumRef,
    raceRef,
    boardRef,
    flyRef,
    fireworks,
    inTopThree: yourFlag !== undefined && yourFlag.place <= 3,
    reduceMotion,
  });
  const scorecard = useScorecardCover(reduceMotion);

  // Results stays mounted under the next screen, where its fireworks and haptics would go on.
  const settle = () => {
    fireworks.stop();
    hush();
  };
  const openShare = () => {
    settle();
    onShare();
  };
  const goHome = () => {
    settle();
    onHome();
  };
  const { asking, askToClose, stay, closeResults } = useCloseWarning(goHome);
  const { swipe, justSwiped } = useStepSwipe(stepHold, turn, !scorecard.open && !asking);
  const swipeMargin = SWIPES_FROM_EDGES ? theme.layout.screenInset : 0;
  const cardProps = (s: Step) => ({
    ref: cardRefs[s],
    shown: shown[s],
    shift: shift[s],
    drag: stepHold.drag[s],
    current: step === s,
  });

  return (
    <Screen testID="results-screen">
      <Fireworks plan={fireworks.plan} holes={fireworks.holes} />
      <ResultsHeader
        firstStep={step === 0}
        onClose={askToClose}
        onBack={() => turn(-1)}
        onShare={openShare}
      />
      <GlideView
        style={[
          styles.fill,
          {
            paddingTop: headerBottom,
            paddingBottom: insets.bottom,
            paddingHorizontal: theme.layout.screenInset,
          },
        ]}
      >
        <StepTrack step={step} onSegment={pick} />
        <GestureDetector gesture={swipe} touchAction="pan-y">
          <View
            collapsable={false}
            style={[
              styles.fill,
              { marginHorizontal: -swipeMargin, paddingHorizontal: swipeMargin },
            ]}
          >
            <View ref={stageRef} style={styles.fill} onLayout={onStageLayout}>
              <StepCard {...cardProps(0)}>
                <PodiumCard
                  ref={podiumRef}
                  view={view.podium}
                  headline={view.headline}
                  carried={carried[0]}
                  reduceMotion={reduceMotion}
                  onReplay={() => {
                    if (!justSwiped()) revealPodium();
                  }}
                />
              </StepCard>
              {stage ? (
                <>
                  <StepCard {...cardProps(1)}>
                    <RaceCard
                      ref={raceRef}
                      stepSwipe={swipe}
                      race={view.race}
                      players={view.players}
                      width={stage.width}
                      stageHeight={stage.height}
                      carried={carried[1]}
                      reduceMotion={reduceMotion}
                    />
                  </StepCard>
                  <StepCard {...cardProps(2)}>
                    <LeaderboardCard
                      ref={boardRef}
                      view={view.leaderboard}
                      failed={fieldFailed}
                      onRetry={onRetryField}
                      width={stage.width}
                      stageHeight={stage.height}
                      carried={carried[2]}
                      reduceMotion={reduceMotion}
                    />
                  </StepCard>
                </>
              ) : null}
            </View>
          </View>
        </GestureDetector>
        <View ref={buttonRef} style={{ marginTop: RESULTS.buttonTop }}>
          <PrimaryButton
            label={copy.results.next[step]}
            onPress={() => (step === 2 ? goHome() : turn(1))}
            testID="results-next"
          />
        </View>
        <TextButton
          label={copy.results.fullScorecard}
          height={RESULTS.textButtonHeight}
          onPress={scorecard.show}
          style={{ marginTop: RESULTS.textButtonTop }}
        />
      </GlideView>
      <FlyLayer ref={flyRef} players={view.players} />
      {scorecard.open ? (
        <ScorecardCover
          game={game}
          round={round}
          progress={scorecard.progress}
          onClose={scorecard.hide}
        />
      ) : null}
      <CloseResultsSheet
        open={asking}
        ballsNext={!game.ballsReturned && !round.dayPass}
        onStay={stay}
        onClose={closeResults}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
