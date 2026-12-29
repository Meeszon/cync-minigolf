import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { useBallArt } from '@/components/ball';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { useGroupGeometry, yourSeatSpot } from '@/components/group/group-geometry';
import { GroupList } from '@/components/group/group-list';
import type { GroupRow } from '@/components/group/group-rows';
import { useGroupNames } from '@/components/group/use-group-names';
import { useGroupRoom } from '@/components/group/use-group-room';
import { EdgeBack, GlideView, useGlideSwap } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { TitleBlock } from '@/components/screen/title-block';
import { Toast, useToast } from '@/components/toast';
import { nameProblem, type BallId, type Player } from '@/domain';
import type { SendResult } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { HeroLayer } from './hero-layer';
import { NameBlock } from './name-block';
import {
  isAway,
  isGrouping,
  isNaming,
  nameProblemMessage,
  pageHelp,
  pageTitle,
  startingState,
  swipesBack,
  type Seat,
} from './pick-ball-view';
import { SeatGrid } from './seat-grid';
import { nameSpot, PICK_LAYOUT, seatLayout } from './seat-layout';
import { useHeroBall } from './use-hero-ball';
import { useKeyboardLift } from './use-keyboard-lift';
import { usePickBall } from './use-pick-ball';
import { useSeatsAway } from './use-seats-away';

export interface PickBallScreenProps {
  seats: readonly Seat[];
  players: readonly Player[];
  group: readonly GroupRow[];
  claimBall: (ball: BallId) => Promise<SendResult>;
  releaseBall: (ball: BallId) => Promise<SendResult>;
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  backLeavesRound: boolean;
  onLeave: () => void;
  onJoin: () => void;
}

export function PickBallScreen({
  seats,
  players,
  group,
  claimBall,
  releaseBall,
  nameBall,
  backLeavesRound,
  onLeave,
  onJoin,
}: PickBallScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const art = useBallArt();
  const toast = useToast();

  const headerBottom = useHeaderBottom();
  const room = useGroupRoom();
  const [titleHeight, setTitleHeight] = useState<number>(PICK_LAYOUT.titleHeight);
  const titleTop = headerBottom + PICK_LAYOUT.titleTop + room.title;
  const buttonBottom = insets.bottom + theme.layout.buttonBottom;
  const buttonTop = height - buttonBottom - theme.layout.buttonHeight;
  const spots = useMemo(
    () =>
      seatLayout(seats.length, {
        width,
        top: titleTop + titleHeight + PICK_LAYOUT.titleGap,
        bottom: buttonTop - PICK_LAYOUT.bandGap,
      }),
    [buttonTop, seats.length, titleHeight, titleTop, width],
  );
  const geometry = useGroupGeometry();
  const heroLift = useSharedValue(0);
  const heroSpots = useMemo(
    () => ({
      seat: (ball: BallId) => spots[seats.findIndex((s) => s.ball === ball)],
      name: nameSpot(width, headerBottom),
      groupSeat: () => yourSeatSpot(geometry, theme.layout),
      lift: heroLift,
    }),
    [geometry, headerBottom, heroLift, seats, spots, theme.layout, width],
  );
  const hero = useHeroBall(heroSpots);
  const names = useGroupNames({
    rows: group,
    nameBall,
    toast,
    unreachable: copy.error.unreachable,
    tooShort: copy.group.tooShort,
  });
  const help = useHelpSheet();

  const [initial] = useState(() =>
    startingState(players.find((p) => seats.some((s) => s.mine && s.ball === p.ball))),
  );
  const flow = usePickBall({
    seats,
    players,
    claimBall,
    releaseBall,
    nameBall,
    hero,
    toast,
    initial,
    flushNames: names.flush,
    onLeave,
    onJoin,
    reduceMotion,
  });
  const { phase, name } = flow.state;
  const away = isAway(phase);
  const naming = isNaming(phase);
  const grouping = isGrouping(phase);
  const picking = phase === 'pick';
  const backwards = phase === 'unseating' || phase === 'returning';
  const landed = phase === 'group' || phase === 'joining' || (grouping && reduceMotion);
  const selecting = picking || phase === 'claiming';
  const heroSeat = seats.find((s) => s.ball === hero.ball);

  const pickStyle = useGlideSwap(!away, away ? 1 : -1);
  const nameStyle = useGlideSwap(naming, backwards || (!naming && !grouping) ? -1 : 1, {
    inDelay: phase === 'unseating' ? NAME_BACK_IN_MS : undefined,
  });
  const seatsStyle = useSeatsAway(away);
  const nameTop = headerBottom + PICK_LAYOUT.nameTop;
  const keyboard = useKeyboardLift({
    nameTop,
    ballRoom: heroSpots.name.y - heroSpots.name.size / 2 - headerBottom - theme.spacing.xs,
    errorShown: flow.state.nameError !== null,
    heroLift,
  });
  const problem = nameProblem(name);
  const problemHint = problem ? nameProblemMessage(problem) : undefined;
  const refusedHint = names.refused ? copy.group.tooShort : undefined;

  return (
    <Screen testID="pick-ball-screen">
      <ScreenHeader
        left={<RoundIconButton icon="back" label={copy.common.back} onPress={flow.back} />}
        title={pageTitle(phase)}
        titleDir={backwards ? -1 : 1}
        right={<RoundIconButton icon="question" label={copy.common.help} onPress={help.show} />}
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <EdgeBack
          onBack={flow.back}
          enabled={swipesBack(phase, backLeavesRound)}
          staysOnPage={!picking}
          top={headerBottom}
        >
          <Animated.View
            pointerEvents="none"
            onLayout={(event) => setTitleHeight(event.nativeEvent.layout.height)}
            style={[
              styles.absolute,
              {
                top: titleTop,
                left: theme.layout.screenInset,
                right: theme.layout.screenInset,
              },
              pickStyle,
            ]}
          >
            <TitleBlock title={copy.pickBall.heading} line={copy.pickBall.line} noLoneWord />
          </Animated.View>

          <SeatGrid
            seats={seats}
            spots={spots}
            art={art}
            picked={flow.picked}
            heroBall={hero.ball}
            picking={picking}
            selecting={selecting}
            style={seatsStyle}
            onTap={flow.tapSeat}
          />

          <GroupList
            art={art}
            rows={group}
            names={names}
            visible={grouping}
            editable={phase === 'group'}
            dir={grouping ? 1 : -1}
            landed={landed}
            top={headerBottom}
            bottom={buttonTop - theme.layout.listBottom}
            geometry={geometry}
            copy={{ ...copy.group, ...copy.group.join }}
          />

          <HeroLayer
            art={art}
            hero={hero}
            seat={heroSeat}
            nameSpot={heroSpots.name}
            naming={naming}
            liftStyle={keyboard.ball}
          />

          <NameBlock
            top={nameTop}
            name={name}
            onChangeText={flow.typeName}
            naming={naming}
            nameError={flow.state.nameError}
            shakeCount={flow.state.shakeCount}
            glideStyle={nameStyle}
            liftStyle={keyboard.block}
            onLayout={keyboard.onBlockLayout}
          />

          <Toast
            message={toast.message}
            bottom={buttonBottom + theme.layout.buttonHeight + theme.spacing.md}
          />

          <PrimaryButton
            label={
              grouping
                ? copy.group.join.button
                : away
                  ? copy.pickBall.continue
                  : copy.pickBall.confirm
            }
            onPress={
              grouping
                ? () => void flow.join()
                : away
                  ? () => void flow.continueOn()
                  : () => void flow.confirm()
            }
            dimmed={grouping ? names.refused : away ? problem !== null : !flow.picked}
            accessibilityHint={grouping ? refusedHint : away ? problemHint : undefined}
            testID="pick-ball-button"
            style={[
              styles.absolute,
              {
                left: theme.layout.screenInset,
                right: theme.layout.screenInset,
                bottom: buttonBottom,
              },
            ]}
          />
        </EdgeBack>
      </GlideView>

      <HelpSheet copy={pageHelp(phase)} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

const NAME_BACK_IN_MS = 400;

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
