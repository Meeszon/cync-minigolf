/* eslint-disable no-restricted-syntax */
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type HostInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import {
  AnotherRoundSheet,
  NextRoundPreview,
  NextRoundSwitcher,
  useNextRoundPrototype,
} from '@/components/prototype-next-round/next-round-prototype';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { TextButton } from '@/components/buttons/text-button';
import { GlideView } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { resultsPlayers, type BallId, type GameState, type Round, type ScoreField } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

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
import { StepTrack } from './steps/step-track';
import { useResultsStage } from './steps/use-results-stage';
import { useResultsSteps } from './steps/use-results-steps';
import { useStepSwipe } from './steps/use-step-swipe';

const HEADING_HEIGHT = 34;

export interface ResultsScreenProps {
  game: GameState;
  round: Round;
  you: BallId | null;
  field: ScoreField | null;
  onHome: () => void;
  onShare: () => void;
}

export function ResultsScreen({ game, round, you, field, onHome, onShare }: ResultsScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const headerBottom = useHeaderBottom();
  const reduceMotion = useReducedMotion();

  const { stage, height: stageHeight, onStageLayout } = useResultsStage();
  const players = useMemo(() => resultsPlayers(game, round, you), [game, round, you]);
  const fit = fitFor(players, HEADING_HEIGHT, stageHeight);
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
  const { step, hush, turn, pick, revealPodium, carried, shown, shift } = useResultsSteps({
    podiumRef,
    raceRef,
    boardRef,
    flyRef,
    fireworks,
    inTopThree: yourFlag !== undefined && yourFlag.place <= 3,
    reduceMotion,
  });
  const swipeHandlers = useStepSwipe(turn);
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
  const proto = useNextRoundPrototype();
  const [choosing, setChoosing] = useState(false);
  const lastLabel = proto.variant === 'A' ? 'Play another round' : copy.results.next[step];
  const onLast = () => {
    if (proto.variant === 'A') {
      settle();
      proto.playAnother('Results');
    } else if (proto.variant === 'C') setChoosing(true);
    else goHome();
  };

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
        <View style={styles.fill} onLayout={onStageLayout} {...swipeHandlers}>
          <StepCard shown={shown[0]} shift={shift[0]} current={step === 0}>
            <PodiumCard
              ref={podiumRef}
              view={view.podium}
              headline={view.headline}
              carried={carried[0]}
              reduceMotion={reduceMotion}
              onReplay={revealPodium}
            />
          </StepCard>
          {stage ? (
            <>
              <StepCard shown={shown[1]} shift={shift[1]} current={step === 1}>
                <RaceCard
                  ref={raceRef}
                  race={view.race}
                  players={view.players}
                  width={stage.width}
                  stageHeight={stage.height}
                  carried={carried[1]}
                  reduceMotion={reduceMotion}
                />
              </StepCard>
              <StepCard shown={shown[2]} shift={shift[2]} current={step === 2}>
                <LeaderboardCard
                  ref={boardRef}
                  view={view.leaderboard}
                  width={stage.width}
                  stageHeight={stage.height}
                  carried={carried[2]}
                  reduceMotion={reduceMotion}
                />
              </StepCard>
            </>
          ) : null}
        </View>
        <View ref={buttonRef} style={{ marginTop: RESULTS.buttonTop }}>
          <PrimaryButton
            label={step === 2 ? lastLabel : copy.results.next[step]}
            onPress={() => (step === 2 ? onLast() : turn(1))}
            testID="results-next"
          />
        </View>
        {proto.variant === 'A' && step === 2 ? (
          <TextButton
            label="Done for today"
            height={RESULTS.textButtonHeight}
            onPress={() => {
              proto.doneForToday('Results');
              goHome();
            }}
            style={{ marginTop: RESULTS.textButtonTop }}
          />
        ) : null}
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
        ballsOut={!game.ballsReturned}
        onStay={stay}
        onClose={closeResults}
      />
      <AnotherRoundSheet
        open={choosing}
        onStay={() => setChoosing(false)}
        onPlay={() => {
          setChoosing(false);
          settle();
          proto.playAnother('sheet');
        }}
        onDone={() => {
          setChoosing(false);
          proto.doneForToday('sheet');
          goHome();
        }}
      />
      <NextRoundPreview game={game} round={round} />
      <NextRoundSwitcher />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
