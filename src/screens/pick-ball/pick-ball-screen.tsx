import { Canvas } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useKeyboardHandler } from 'react-native-keyboard-controller';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ball, SeatBall, useBallArt } from '@/components/ball';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { TextField } from '@/components/fields/text-field';
import { GroupList, useGroupGeometry, yourSeatSpot } from '@/components/group/group-list';
import type { GroupRow } from '@/components/group/group-rows';
import { useGroupNames } from '@/components/group/use-group-names';
import { bezier, GlideView, useGlideSwap, useKeyboardHeight } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { HELP_BUTTON_LABEL, HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { TitleBlock } from '@/components/screen/title-block';
import { Toast, useToast } from '@/components/toast';
import { cleanName, NAME_MAX_LENGTH, type BallId, type Player } from '@/domain';
import type { SendResult } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { GROUP_COPY, GROUP_LIST_COPY, GROUP_MESSAGES } from '../group-copy';
import { ColorRing } from './color-ring';
import { KEYBOARD_DOWN, liftOnTheWay } from './keyboard-travel';
import {
  isAway,
  isGrouping,
  isNaming,
  MESSAGES,
  pageHelp,
  pageTitle,
  startingFlow,
  type Seat,
} from './pick-flow';
import { nameSpot, PICK_LAYOUT, seatLayout } from './seat-layout';
import { useHeroBall } from './use-hero-ball';
import { usePickFlow } from './use-pick-flow';

export interface PickBallScreenProps {
  seats: readonly Seat[];
  players: readonly Player[];
  group: readonly GroupRow[];
  claimBall: (ball: BallId) => Promise<SendResult>;
  releaseBall: (ball: BallId) => Promise<SendResult>;
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  onLeave: () => void;
  onJoin: () => void;
}

/** Pick your ball, Your name and Your group as one screen, so the picked ball travels across. */
export function PickBallScreen({
  seats,
  players,
  group,
  claimBall,
  releaseBall,
  nameBall,
  onLeave,
  onJoin,
}: PickBallScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const art = useBallArt();
  const toast = useToast();

  const headerBottom = useHeaderBottom();
  const buttonBottom = insets.bottom + theme.layout.buttonBottom;
  const buttonTop = height - buttonBottom - theme.layout.buttonHeight;
  const spots = useMemo(
    () =>
      seatLayout(seats.length, {
        width,
        top: headerBottom + PICK_LAYOUT.bandTop,
        bottom: buttonTop - PICK_LAYOUT.bandGap,
      }),
    [buttonTop, headerBottom, seats.length, width],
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
    unreachable: GROUP_MESSAGES.unreachable,
  });
  const help = useHelpSheet();

  const [initial] = useState(() =>
    startingFlow(players.find((p) => seats.some((s) => s.mine && s.ball === p.ball))),
  );
  const flow = usePickFlow({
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
  // Back from Your group, Your name waits for the ball to pass it.
  const nameStyle = useGlideSwap(naming, backwards || (!naming && !grouping) ? -1 : 1, {
    inDelay: phase === 'unseating' ? NAME_BACK_IN_MS : undefined,
  });
  const seatsStyle = useSeatsAway(away);
  const nameTop = headerBottom + PICK_LAYOUT.nameTop;
  const keyboard = useKeyboardLift({
    nameTop,
    ballRoom: heroSpots.name.y - heroSpots.name.size / 2 - headerBottom - theme.spacing.xs,
    errorShown: flow.state.nameError,
    heroLift,
  });
  const typed = cleanName(name);

  return (
    <Screen testID="pick-ball-screen">
      <ScreenHeader
        left={<RoundIconButton icon="back" label="Back" onPress={flow.back} />}
        title={pageTitle(phase)}
        titleDir={backwards ? -1 : 1}
        right={<RoundIconButton icon="question" label={HELP_BUTTON_LABEL} onPress={help.show} />}
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Animated.View
          pointerEvents="none"
          style={[
            styles.absolute,
            {
              top: headerBottom + PICK_LAYOUT.titleTop,
              left: theme.layout.screenInset,
              right: theme.layout.screenInset,
            },
            pickStyle,
          ]}
        >
          <TitleBlock title="Pick your ball" line="Match your ball’s logo color." />
        </Animated.View>

        <Animated.View
          accessibilityLabel="Balls in this round"
          pointerEvents={picking ? 'box-none' : 'none'}
          style={StyleSheet.absoluteFill}
          accessibilityElementsHidden={!picking}
          importantForAccessibility={picking ? 'auto' : 'no-hide-descendants'}
        >
          {seats.map((seat, i) => {
            const spot = spots[i];
            if (!spot) return null;
            const isPicked = seat.ball === flow.picked;
            return (
              <Animated.View
                key={seat.ball}
                style={[
                  styles.absolute,
                  { left: spot.x - spot.colW / 2, top: spot.y - spot.size / 2 },
                  seatsStyle,
                ]}
              >
                <SeatBall
                  art={art}
                  color={seat.print}
                  size={spot.size}
                  width={spot.colW}
                  labelGap={spot.labelGap}
                  label={seat.label}
                  taken={seat.taken}
                  picked={isPicked && selecting}
                  ringInstant={!selecting}
                  ballHidden={seat.ball === hero.ball && !picking}
                  onPress={() => flow.tapSeat(seat.ball)}
                  accessibilityLabel={seatLabel(seat, isPicked)}
                  testID={`seat-${seat.ball}`}
                />
              </Animated.View>
            );
          })}
        </Animated.View>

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
          copy={GROUP_LIST_COPY}
        />

        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, keyboard.ball]}>
          {/* Always there (empty until a ball rises), so the hero draws on its first frame. */}
          {art ? (
            <Canvas style={StyleSheet.absoluteFill} colorSpace="srgb">
              <Ball
                art={art}
                color={heroSeat?.print ?? theme.colors.primaryFill}
                pose={hero.pose}
              />
            </Canvas>
          ) : null}
          {heroSeat ? <ColorRing pose={hero.pose} t={hero.ring} color={heroSeat.print} /> : null}
        </Animated.View>

        {/* Its own layer, so only the ball itself takes a finger (to spin it). */}
        <Animated.View
          pointerEvents={naming ? 'box-none' : 'none'}
          style={[StyleSheet.absoluteFill, keyboard.ball]}
        >
          {heroSeat ? (
            <GestureDetector gesture={hero.spinGesture}>
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={`Your ball, with a ${heroSeat.colorName.toLowerCase()} ${theme.venue.name} logo`}
                style={[
                  styles.absolute,
                  {
                    left: heroSpots.name.x - heroSpots.name.size / 2,
                    top: heroSpots.name.y - heroSpots.name.size / 2,
                    width: heroSpots.name.size,
                    height: heroSpots.name.size,
                  },
                ]}
              />
            </GestureDetector>
          ) : null}
        </Animated.View>

        {/* Two views: two animated styles setting the same transform on one view fight. */}
        <Animated.View
          pointerEvents={naming ? 'box-none' : 'none'}
          accessibilityElementsHidden={!naming}
          importantForAccessibility={naming ? 'auto' : 'no-hide-descendants'}
          style={[
            styles.absolute,
            { top: nameTop, left: theme.layout.screenInset, right: theme.layout.screenInset },
            keyboard.block,
          ]}
          onLayout={keyboard.onBlockLayout}
        >
          <Animated.View pointerEvents="box-none" style={nameStyle}>
            <TitleBlock title="What’s your name?" line="Your group sees it on the scoreboard." />
            <TextField
              value={name}
              onChangeText={flow.typeName}
              placeholder="Your name"
              accessibilityLabel="What’s your name?"
              accessibilityHint="Your group sees it on the scoreboard."
              autoComplete="given-name"
              textContentType="givenName"
              autoCapitalize="words"
              autoCorrect={false}
              spellCheck={false}
              maxLength={NAME_MAX_LENGTH}
              returnKeyType="done"
              editable={naming}
              error={flow.state.nameError ? MESSAGES.noName : null}
              testID="name-field"
              shakeCount={flow.state.shakeCount}
              style={{ marginTop: theme.spacing.xxl }}
            />
          </Animated.View>
        </Animated.View>

        <Toast
          message={toast.message}
          bottom={buttonBottom + theme.layout.buttonHeight + theme.layout.toastGap}
        />

        <PrimaryButton
          label={grouping ? GROUP_COPY.button : away ? 'Continue' : 'This is my ball'}
          onPress={
            grouping
              ? () => void flow.join()
              : away
                ? () => void flow.continueOn()
                : () => void flow.confirm()
          }
          // Dimmed but still tappable: a tap points at what's missing.
          dimmed={grouping ? false : away ? typed === '' : !flow.picked}
          accessibilityHint={away && !grouping && typed === '' ? MESSAGES.noName : undefined}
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
      </GlideView>

      <HelpSheet copy={pageHelp(phase)} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

const NAME_BACK_IN_MS = 400;

function seatLabel(seat: Seat, picked: boolean): string {
  const ball = `${seat.colorName} ball`;
  if (seat.taken) return seat.holder ? `${ball}, taken by ${seat.holder}` : `${ball}, taken`;
  if (seat.mine) return `${ball}, yours`;
  return picked ? `${ball}, picked` : ball;
}

// The other balls fade in place rather than glide (too busy around the rising ball); the picked
// one is hidden under the 3D ball meanwhile, so the grid can fade as one.
function useSeatsAway(away: boolean) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(away ? 0 : 1);

  useEffect(() => {
    const easing = bezier(theme.motion.easing.out);
    shown.set(
      away
        ? withTiming(0, { duration: reduceMotion ? 120 : 200, easing })
        : withDelay(
            reduceMotion ? 60 : 120,
            withTiming(1, { duration: reduceMotion ? 180 : 260, easing }),
          ),
    );
  }, [away, reduceMotion, shown, theme.motion.easing.out]);

  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ scale: reduceMotion ? 1 : 0.94 + 0.06 * shown.get() }],
  }));
}

// Lifts Your name just enough that the field (or its error) sits on the keyboard; the ball rises
// with it, but no higher than just under the header.
function useKeyboardLift({
  nameTop,
  ballRoom,
  errorShown,
  heroLift,
}: {
  nameTop: number;
  ballRoom: number;
  errorShown: boolean;
  heroLift: SharedValue<number>;
}) {
  const { height } = useWindowDimensions();
  const theme = useTheme();
  const keyboard = useKeyboardHeight();
  const travel = useSharedValue(KEYBOARD_DOWN);
  const blockHeight = useSharedValue(0);
  const gap = theme.layout.keyboardGap;
  // The room TextField keeps for its error line under the field.
  const errorRoom = theme.spacing.xs + (theme.text.status.lineHeight ?? 0);
  const error = useSharedValue(errorShown ? 1 : 0);
  useEffect(() => {
    error.set(withTiming(errorShown ? 1 : 0, { duration: 200 }));
  }, [error, errorShown]);

  const lift = useDerivedValue(() => {
    if (blockHeight.get() === 0) return 0;
    const { toHeight } = travel.get();
    const bottom = nameTop + blockHeight.get() - errorRoom * (1 - error.get());
    const restingLift = toHeight > 0 ? Math.max(0, bottom + gap - (height - toHeight)) : 0;
    return liftOnTheWay(travel.get(), keyboard.get(), restingLift);
  });
  useKeyboardHandler(
    {
      onStart: (event) => {
        'worklet';
        travel.set({
          fromHeight: keyboard.get(),
          toHeight: event.height,
          fromLift: lift.get(),
        });
      },
    },
    [],
  );

  const ballLift = useDerivedValue(() => Math.min(lift.get(), Math.max(0, ballRoom)));
  useAnimatedReaction(
    () => ballLift.get(),
    (now) => heroLift.set(now),
  );

  return {
    block: useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] })),
    ball: useAnimatedStyle(() => ({ transform: [{ translateY: -ballLift.get() }] })),
    onBlockLayout: (event: LayoutChangeEvent) => blockHeight.set(event.nativeEvent.layout.height),
  };
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
