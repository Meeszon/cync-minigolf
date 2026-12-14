import { memo, useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { RankList } from '@/components/ranking/rank-list';
import { ScoreStepper } from '@/components/scores/score-stepper';
import { useTheme } from '@/theme/theme-provider';

import type { FixCell } from './fix-view';
import { ROUND_COPY } from './round-copy';
import type { RoundView } from './round-view';
import type { RoundPhaseName } from './use-round-phase';

/** The players in turn order, with the highlight on whoever's turn it is. */
export const PlayerList = memo(function PlayerList({
  view,
  phase,
  bottom,
  editing,
  editInstant,
  editRowHeight,
  cells,
  onStep,
  onRestore,
}: {
  view: RoundView;
  phase: RoundPhaseName;
  bottom: number;
  /** The hole picker: each row's stepper in place of its count. */
  editing: boolean;
  editInstant: boolean;
  editRowHeight: number;
  cells: readonly FixCell[];
  onStep: (ball: string, delta: -1 | 1) => void;
  onRestore: (ball: string) => void;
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
    // From the moment the ball starts rolling.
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
  // The steppers stay mounted (hidden) once the round is on, so they can fade both ways. While
  // fixing, nobody is to putt: no bold name, no dimmed row.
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
          onStep={(delta) => onStep(cell.ball, delta)}
          accessibilityLabel={cell.accessibilityLabel}
          name={cell.name}
          back={
            cell.changed
              ? { to: cell.back, label: cell.backLabel, onPress: () => onRestore(cell.ball) }
              : null
          }
        />
      ) : undefined;
      return editing ? { ...row, done: false, bold: false, editor } : { ...row, editor };
    });
  }, [cells, editing, onRestore, onStep, phase, view.rows]);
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
        editRowHeight={editRowHeight}
        accessibilityLabel={
          view.status === 'notStarted'
            ? 'Players, round not started'
            : `Players on hole ${view.hole}`
        }
      />
    </Animated.View>
  );
});

export function Dimmed({ dimmed, children }: { dimmed: boolean; children: ReactNode }) {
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

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
