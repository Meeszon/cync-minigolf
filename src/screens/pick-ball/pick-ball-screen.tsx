import { Canvas } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedKeyboard,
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
import { bezier, GlideView, useGlideSwap } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { TitleBlock } from '@/components/screen/title-block';
import { Toast, useToast } from '@/components/toast';
import { cleanName, NAME_MAX_LENGTH, type BallId, type Player } from '@/domain';
import type { SendResult } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { GROUP_COPY, type GroupRow } from '../your-group/group-flow';
import { GroupList, useGroupGeometry, yourSeatSpot } from '../your-group/group-list';
import { useGroupNames } from '../your-group/use-group-names';
import { ColorRing } from './color-ring';
import {
  isAway,
  isGrouping,
  isNaming,
  MESSAGES,
  pageTitle,
  startingFlow,
  type Seat,
} from './pick-flow';
import { nameSpot, PICK_LAYOUT, seatLayout } from './seat-layout';
import { useHeroBall } from './use-hero-ball';
import { usePickFlow } from './use-pick-flow';

interface PickBallScreenProps {
  seats: readonly Seat[];
  players: readonly Player[];
  /** Your group's rows (groupRows). */
  group: readonly GroupRow[];
  claimBall: (ball: BallId) => Promise<SendResult>;
  releaseBall: (ball: BallId) => Promise<SendResult>;
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  /** Back from Pick your ball: leave the round. */
  onLeave: () => void;
  /** Join the round, on Your group: on to the round. */
  onJoin: () => void;
}

/**
 * Pick your ball, Your name and Your group (PickBall, YourName and Group-Start on All screens;
 * transition B and Scr_name on the App walkthrough), one screen on one ground: the round's balls
 * in their seats; the one you pick turns 3D and rises and spins up into Your name, where it floats
 * and sways while you type your name. Continue rolls it into your seat on Your group, where
 * friends drop in live and open seats get names. Back rewinds each step.
 */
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
  useDevTiming(art !== null);
  const toast = useToast();

  // Where things sit (seat-layout.ts).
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
  // How far the keyboard has lifted the ball's layer on Your name (useKeyboardLift writes it).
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
  const names = useGroupNames({ rows: group, nameBall, toast });

  // Back after a relaunch with a name given: straight to Your group.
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
  // Back from Your group or to Pick your ball: things swap downwards.
  const backwards = phase === 'unseating' || phase === 'returning';
  // The seat ball in your row shows once the ball has landed on it (at once under reduced motion).
  const landed = phase === 'group' || phase === 'joining' || (grouping && reduceMotion);
  // The selection ring stays on while the claim is out.
  const selecting = picking || phase === 'claiming';
  const heroSeat = seats.find((s) => s.ball === hero.ball);

  // Around the ball (Glide, vertical): up when it rises, down on Back.
  const pickStyle = useGlideSwap(!away, away ? 1 : -1);
  // Back from Your group, Your name comes in from above once the ball has passed it (400 ms).
  const nameStyle = useGlideSwap(naming, backwards || (!naming && !grouping) ? -1 : 1, {
    inDelay: phase === 'unseating' ? NAME_BACK_IN_MS : undefined,
  });
  const seatsStyle = useSeatsAway(away);
  const nameTop = headerBottom + PICK_LAYOUT.nameTop;
  const keyboard = useKeyboardLift({
    nameTop,
    // The ball may rise until it is just under the header.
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
        // OPEN: Help and Profile. Where Help goes is not designed yet.
        right={<RoundIconButton icon="help" label="Help" />}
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
          {heroSeat ? (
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
          ) : null}
        </Animated.View>

        {/*
          Two views, one transform each: the outer one rides up with the keyboard, the inner one
          glides in and out (two animated styles setting the same transform on one view fight).
        */}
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
              // Return puts the keyboard away; Continue goes on.
              returnKeyType="done"
              editable={naming}
              error={flow.state.nameError ? MESSAGES.noName : null}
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
          // Dimmed until there is a name; a tap then points at the field.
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
    </Screen>
  );
}

/** Back from Your group: Your name's words come in this long after the tap. */
const NAME_BACK_IN_MS = 400;

function seatLabel(seat: Seat, picked: boolean): string {
  const ball = `${seat.colorName} ball`;
  if (seat.taken) return seat.holder ? `${ball}, taken by ${seat.holder}` : `${ball}, taken`;
  if (seat.mine) return `${ball}, yours`;
  return picked ? `${ball}, picked` : ball;
}

/**
 * The balls you did not pick don't glide (too busy around the rising ball): they fade where they
 * are and settle back to .94 (200 ms); on Back they return, 260 ms from 120 ms. The picked one is
 * hidden under the 3D ball meanwhile, so the whole grid can fade as one.
 */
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

/** DEV: logs how long the screen took to mount, and to have its ball art. */
function useDevTiming(artReady: boolean) {
  const [started] = useState(() => Date.now());
  useEffect(() => {
    if (__DEV__) console.log(`[timing] Pick your ball mounted: ${Date.now() - started} ms`);
  }, [started]);
  useEffect(() => {
    if (__DEV__ && artReady) {
      console.log(`[timing] Pick your ball has its ball art: ${Date.now() - started} ms`);
    }
  }, [artReady, started]);
}

/**
 * With the keyboard up, Your name moves up just enough that the field sits right on the keyboard,
 * 6 px above it (with an error, its line under the field does). Moving no further than that
 * keeps the heading clear of the ball, which goes up with it but no further than just under the
 * header. The lift is worked out on the UI thread from the keyboard's height each frame
 * (useAnimatedKeyboard), so it follows the keyboard exactly, opening and closing, with nothing on
 * the JS thread: no listeners, no timing, no state or layout change. The block's height is
 * measured once when it is laid out (the heading may wrap to two lines on a narrow phone; the
 * error line keeps its room, so it does not change).
 */
function useKeyboardLift({
  nameTop,
  ballRoom,
  errorShown,
  heroLift,
}: {
  nameTop: number;
  ballRoom: number;
  errorShown: boolean;
  /** Written with how far the ball's layer is lifted. */
  heroLift: SharedValue<number>;
}) {
  const { height } = useWindowDimensions();
  const theme = useTheme();
  const keyboard = useAnimatedKeyboard();
  const blockHeight = useSharedValue(0);
  const gap = theme.layout.keyboardGap;
  // The room the error line keeps under the field (TextField: 8 px, then a 20 px line).
  const errorRoom = theme.spacing.xs + (theme.text.status.lineHeight ?? 0);
  // How much of that room counts: all of it while the error shows.
  const error = useSharedValue(errorShown ? 1 : 0);
  useEffect(() => {
    error.set(withTiming(errorShown ? 1 : 0, { duration: 200 }));
  }, [error, errorShown]);

  const lift = useDerivedValue(() => {
    const kb = keyboard.height.get();
    if (kb <= 0 || blockHeight.get() === 0) return 0;
    const bottom = nameTop + blockHeight.get() - errorRoom * (1 - error.get());
    return Math.max(0, bottom + gap - (height - kb));
  });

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
