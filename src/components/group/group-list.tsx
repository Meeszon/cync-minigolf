import { useEffect, useMemo, type ComponentProps } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { BallArt, BallSpot } from '@/components/ball';
import {
  GlideSwapView,
  useGlideSwap,
  useKeyboardHeight,
  type GlideDirection,
} from '@/components/motion';
import { PlayerRow, rowSeatMark } from '@/components/players/player-row';
import { TitleBlock } from '@/components/screen/title-block';
import { NAME_MAX_LENGTH } from '@/domain';
import type { Theme } from '@/theme/theme';
import { useTheme } from '@/theme/theme-provider';

import { GROUP_LAYOUT } from './group-layout';
import { isNameField, ONBOARDING_NAMING, ROUND_NAMING, type GroupRow } from './group-rows';
import type { useGroupNames } from './use-group-names';

/** Your group's entrance, in ms after Continue, timed to the ball rolling into your seat. */
export const GROUP_IN = {
  heading: 450,
  rows: 520,
  stagger: [0, 40, 70, 90, 105, 115],
  yourCard: 660,
  yourName: 720,
  yourTag: 820,
  yourTagDuration: 200,
} as const;

/** Your seat on Your group, and how its mark prints (BallPose.seatMark). */
export interface GroupSeat extends BallSpot {
  seatMark: number;
}

/** The list's words, from the screen. */
export interface GroupListCopy {
  title: string;
  line: string;
  /** VoiceOver: the list. */
  list: string;
  you: string;
  joinedTag: (row: GroupRow) => string;
  fieldLabel: (row: GroupRow) => string;
}

/** Where Your group's list is, for the ball that lands in your seat. */
export interface GroupGeometry {
  listTop: SharedValue<number>;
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

/** Your seat's ball on screen (the first row's), where it is now. */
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
  visible: boolean;
  editable: boolean;
  dir: GlideDirection;
  landed: boolean;
  top: number;
  bottom: number;
  geometry: GroupGeometry;
  copy: GroupListCopy;
  /** Your group during the round: your own row is a field too, and rows have no entrance. */
  round?: boolean;
}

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
  copy,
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
    opacity: Math.max(0, Math.min(1, 1 - (lift.get() - GROUP_LAYOUT.titleTop) / 24)),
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
            { paddingTop: GROUP_LAYOUT.titleTop, paddingHorizontal: layout.screenInset },
            block,
          ]}
        >
          {/* Two views: both styles set opacity, and on one view the last one written wins. */}
          <Animated.View pointerEvents="none" style={heading}>
            <Animated.View style={headingFade}>
              <TitleBlock title={copy.title} line={copy.line} />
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
            accessibilityLabel={copy.list}
          >
            {rows.map((row) => {
              if (row.kind === 'you') {
                return (
                  <SeatRow
                    key={row.ball}
                    row={row}
                    art={art}
                    names={names}
                    copy={copy}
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
                  <SeatRow
                    row={row}
                    art={art}
                    names={names}
                    copy={copy}
                    editable={editable}
                    round={round}
                  />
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
 * Opens at once, shuts once the parts have glided out: off Your group nothing in it can show in
 * any frame, whatever its parts' own styles are doing.
 */
function useGate(visible: boolean) {
  const theme = useTheme();
  const open = useSharedValue(visible ? 1 : 0);
  useEffect(() => {
    if (visible) {
      open.set(1);
      return;
    }
    open.set(withDelay(theme.motion.glide.out + 60, withTiming(0, { duration: 0 })));
  }, [open, theme.motion.glide.out, visible]);
  return useAnimatedStyle(() => ({ opacity: open.get() }));
}

// Always the same PlayerRow, so a seat a friend claims live stays mounted and plays its arrival.
function SeatRow({
  row,
  art,
  names,
  copy,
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
  copy: GroupListCopy;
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
        tag={row.kind === 'you' ? copy.you : copy.joinedTag(row)}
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
      tag={row.kind === 'you' ? copy.you : undefined}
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
      accessibilityLabel={copy.fieldLabel(row)}
    />
  );
}

type AnimatedViewStyle = ComponentProps<typeof PlayerRow>['cardStyle'];

// Lifts the list just enough that the row being typed in sits `keyboardGap` above the keyboard.
function useListLift(geometry: GroupGeometry, focusedRow: SharedValue<number>, visible: boolean) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const keyboard = useKeyboardHeight();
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
      const moving = keyboard.get() > 0 && before !== null && before >= 0;
      row.set(moving ? withTiming(next, { duration: 250 }) : next);
    },
  );
  // Once the keyboard is down and Your group has gone, no row is being typed in.
  useAnimatedReaction(
    () => keyboard.get() <= 0 && !active.get(),
    (idle) => {
      if (idle && focusedRow.get() >= 0) focusedRow.set(-1);
    },
  );

  const lift = useDerivedValue(() => {
    const kb = keyboard.get();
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
