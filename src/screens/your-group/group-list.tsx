import { useEffect, useMemo, type ComponentProps } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedKeyboard,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { BallArt } from '@/components/ball';
import { GlideSwapView, useGlideSwap, type GlideDirection } from '@/components/motion';
import { PlayerRow, rowSeatMark } from '@/components/players/player-row';
import { TitleBlock } from '@/components/screen/title-block';
import type { Theme } from '@/theme/theme';
import { useTheme } from '@/theme/theme-provider';

import { NAME_MAX_LENGTH } from '../pick-ball/pick-flow';
import { PICK_LAYOUT } from '../pick-ball/seat-layout';
import type { GroupSeat } from '../pick-ball/use-hero-ball';
import {
  GROUP_COPY,
  GROUP_ROUND_COPY,
  isNameField,
  joinedTag,
  ONBOARDING_NAMING,
  ROUND_NAMING,
  seatFieldLabel,
  type GroupRow,
} from './group-flow';
import type { useGroupNames } from './use-group-names';

/**
 * Your group's choreography (the walkthrough's runGlide), in ms after Continue: the ball rolls
 * into your seat over 1 s. The heading comes in once the ball is past it, the other rows just
 * after with a shrinking stagger, and your own row assembles under the ball as it lands.
 */
export const GROUP_IN = {
  heading: 450,
  rows: 520,
  stagger: [0, 40, 70, 90, 105, 115],
  yourCard: 660,
  yourName: 720,
  yourTag: 820,
  yourTagDuration: 200,
} as const;

/** Where Your group's list is, for the ball that lands in your seat. */
export interface GroupGeometry {
  /** The top of the list on screen, as laid out. */
  listTop: SharedValue<number>;
  /** How far the list is scrolled. */
  scrollY: SharedValue<number>;
  /** How far the keyboard has lifted the list. */
  lift: SharedValue<number>;
}

export function useGroupGeometry(): GroupGeometry {
  const listTop = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const lift = useSharedValue(0);
  return useMemo(() => ({ listTop, scrollY, lift }), [lift, listTop, scrollY]);
}

/** Your seat's ball on screen: the first row's, where it is now. */
export function yourSeatSpot(geometry: GroupGeometry, layout: Theme['layout']): GroupSeat {
  return {
    x: layout.screenInset + layout.rowPadLeft + layout.rowBall / 2,
    y: geometry.listTop.get() + layout.rowHeight / 2 - geometry.scrollY.get() - geometry.lift.get(),
    size: layout.rowBall,
    seatMark: rowSeatMark(layout.rowBall, layout.rowBallMark),
  };
}

interface GroupListProps {
  art: BallArt | null;
  rows: readonly GroupRow[];
  names: ReturnType<typeof useGroupNames>;
  /** Your group shows (or the ball is on its way into its seat). */
  visible: boolean;
  /** Fields take typing (not while the ball travels or the round is being joined). */
  editable: boolean;
  /** The way the last swap went: 1 on to Your group, -1 back to Your name. */
  dir: GlideDirection;
  /** The ball has landed in your seat: the seat ball shows. */
  landed: boolean;
  /** The bottom of the header row, and the bottom of the list (16 above the button). */
  top: number;
  bottom: number;
  geometry: GroupGeometry;
  /**
   * Your group during the round (YourGroup-Round): your own row is a field too (tag "You"), a
   * field with a name in it looks like a joined row, and the line says "Tap a name to change it."
   * The page glides in as a whole, so nothing in the list has an entrance of its own.
   */
  round?: boolean;
}

/**
 * Your group (Group-Start, list A2 on All screens): "Who’s playing?", then one row per ball. With
 * the keyboard up, the list moves up just enough that the row being typed in sits 6 px above the
 * keyboard, worked out on the UI thread each frame (as Your name); what goes up past the header is
 * cut off there, and the heading fades as it goes.
 */
export function GroupList({
  art,
  rows,
  names,
  visible,
  editable,
  dir,
  landed,
  top,
  bottom,
  geometry,
  round = false,
}: GroupListProps) {
  const theme = useTheme();
  const { layout } = theme;
  const lift = useListLift(geometry, names.focusedRow, visible);

  const heading = useGlideSwap(visible, dir, { inDelay: GROUP_IN.heading });
  const card = useGlideSwap(visible, dir, { k: 0.5, inDelay: GROUP_IN.yourCard });
  const name = useGlideSwap(visible, dir, { k: 0.5, inDelay: GROUP_IN.yourName });
  const tag = useGlideSwap(visible, dir, {
    k: 0,
    inDelay: GROUP_IN.yourTag,
    inDuration: GROUP_IN.yourTagDuration,
  });

  const block = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] }));
  const gate = useGate(visible);
  const headingFade = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, 1 - (lift.get() - PICK_TITLE_TOP) / 24)),
  }));
  const onScroll = useAnimatedScrollHandler((event) => {
    geometry.scrollY.set(event.contentOffset.y);
  });
  const onListLayout = (event: LayoutChangeEvent) =>
    geometry.listTop.set(top + event.nativeEvent.layout.y);

  let other = 0;

  return (
    <View
      pointerEvents={visible ? 'box-none' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={[styles.clip, { top, height: Math.max(0, bottom - top) }]}
    >
      <Animated.View pointerEvents="box-none" style={[styles.gate, gate]}>
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.block,
            { paddingTop: PICK_TITLE_TOP, paddingHorizontal: layout.screenInset },
            block,
          ]}
        >
          {/* One animated style per view: both set opacity, and on one view the one written last
            would win (the fade's 1 showed the heading behind Your name). */}
          <Animated.View pointerEvents="none" style={heading}>
            <Animated.View style={headingFade}>
              <TitleBlock
                title={round ? GROUP_ROUND_COPY.title : GROUP_COPY.title}
                line={round ? GROUP_ROUND_COPY.line : GROUP_COPY.line}
              />
            </Animated.View>
          </Animated.View>
          <Animated.ScrollView
            onLayout={onListLayout}
            onScroll={onScroll}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={[styles.list, { marginTop: layout.listTop }]}
            contentContainerStyle={{ gap: layout.rowGap }}
            accessibilityLabel="Players in this round"
          >
            {rows.map((row) => {
              if (row.kind === 'you') {
                return (
                  <SeatRow
                    key={row.ball}
                    row={row}
                    art={art}
                    names={names}
                    editable={editable}
                    round={round}
                    ballHidden={!landed}
                    cardStyle={card}
                    nameStyle={name}
                    tagStyle={tag}
                  />
                );
              }
              const k = other++;
              const delay =
                GROUP_IN.rows + GROUP_IN.stagger[Math.min(k, GROUP_IN.stagger.length - 1)];
              return (
                <GlideSwapView key={row.ball} visible={visible} dir={dir} inDelay={delay}>
                  <SeatRow row={row} art={art} names={names} editable={editable} round={round} />
                </GlideSwapView>
              );
            })}
          </Animated.ScrollView>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/**
 * Your group as a whole: shown at once when it comes in (its parts then glide in, each in turn),
 * and cut off for good once its parts have glided out (140 ms). Off Your group nothing in it can
 * show in any frame, whatever its parts' own styles are doing (also on the first frame, and after
 * a relaunch).
 */
function useGate(visible: boolean) {
  const theme = useTheme();
  const open = useSharedValue(visible ? 1 : 0);
  useEffect(() => {
    if (visible) {
      open.set(1);
      return;
    }
    // Once the parts are out (their glide out, and a little more), the gate shuts.
    open.set(withDelay(theme.motion.glide.out + 60, withTiming(0, { duration: 0 })));
  }, [open, theme.motion.glide.out, visible]);
  return useAnimatedStyle(() => ({ opacity: open.get() }));
}

/**
 * One row of the list, whatever it is: a joined player, or a name field (an open seat; during
 * the round your own row too). Always the same PlayerRow, so a seat a friend claims live stays
 * mounted and plays its arrival (the name and tag rise in, the ball comes up to full).
 */
function SeatRow({
  row,
  art,
  names,
  editable,
  round,
  ballHidden,
  cardStyle,
  nameStyle,
  tagStyle,
}: {
  row: GroupRow;
  art: BallArt | null;
  names: ReturnType<typeof useGroupNames>;
  editable: boolean;
  round: boolean;
  ballHidden?: boolean;
  cardStyle?: AnimatedViewStyle;
  nameStyle?: AnimatedViewStyle;
  tagStyle?: AnimatedViewStyle;
}) {
  const shared = {
    art,
    color: row.print,
    ballHidden,
    cardStyle,
    nameStyle,
    tagStyle,
    testID: `group-row-${row.ball}`,
  };
  if (!isNameField(row, round ? ROUND_NAMING : ONBOARDING_NAMING)) {
    return (
      <PlayerRow
        {...shared}
        kind="joined"
        name={row.name}
        tag={row.kind === 'you' ? 'You' : joinedTag(row)}
      />
    );
  }
  const value = names.valueOf(row);
  const empty = value.trim() === '';
  return (
    <PlayerRow
      {...shared}
      kind="field"
      value={value}
      placeholder={row.colorName}
      tag={row.kind === 'you' ? 'You' : undefined}
      // During the round a field with a name in it looks like a joined row (the walkthrough's aFill).
      filled={round && !empty}
      ballDimmed={empty}
      onChangeText={(text) => names.type(row.ball, text)}
      onFocus={() => names.focus(row.ball)}
      onBlur={() => names.blur(row.ball)}
      onSubmitEditing={() => names.submit(row.ball)}
      submitBehavior="submit"
      returnKeyType={names.returnKey(row.ball)}
      maxLength={NAME_MAX_LENGTH}
      editable={editable}
      inputRef={names.inputRef(row.ball)}
      accessibilityLabel={seatFieldLabel(row)}
    />
  );
}

type AnimatedViewStyle = ComponentProps<typeof PlayerRow>['cardStyle'];

/** The heading sits this far under the header row (as Pick your ball's). */
const PICK_TITLE_TOP = PICK_LAYOUT.titleTop;

/**
 * The keyboard lift: just enough that the row being typed in sits `keyboardGap` above the
 * keyboard. It follows the keyboard frame by frame (useAnimatedKeyboard); moving to another row
 * with the keyboard up eases over 250 ms. No React state changes on the way.
 */
function useListLift(geometry: GroupGeometry, focusedRow: SharedValue<number>, visible: boolean) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const keyboard = useAnimatedKeyboard();
  const { rowHeight, rowGap, keyboardGap } = theme.layout;
  const row = useSharedValue(-1);
  const active = useDerivedValue(() => visible);

  useAnimatedReaction(
    () => focusedRow.get(),
    (next, before) => {
      if (next < 0) {
        row.set(-1);
        return;
      }
      const moving = keyboard.height.get() > 0 && before !== null && before >= 0;
      row.set(moving ? withTiming(next, { duration: 250 }) : next);
    },
  );
  // Once the keyboard is down and Your group has gone, no row is being typed in.
  useAnimatedReaction(
    () => keyboard.height.get() <= 0 && !active.get(),
    (idle) => {
      if (idle && focusedRow.get() >= 0) focusedRow.set(-1);
    },
  );

  const lift = useDerivedValue(() => {
    const kb = keyboard.height.get();
    const i = row.get();
    if (kb <= 0 || i < 0) return 0;
    const bottom =
      geometry.listTop.get() + (i + 1) * rowHeight + i * rowGap - geometry.scrollY.get();
    return Math.max(0, bottom + keyboardGap - (height - kb));
  });
  useAnimatedReaction(
    () => lift.get(),
    (now) => geometry.lift.set(now),
  );
  return lift;
}

const styles = StyleSheet.create({
  clip: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  gate: {
    flex: 1,
  },
  block: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
});
