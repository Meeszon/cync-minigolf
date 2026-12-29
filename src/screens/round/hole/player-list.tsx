import { memo, useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { bezier, evenWhenReduced } from '@/components/motion';
import { ScoreStepper } from '@/components/scores/score-stepper';
import { rectRef } from '@/monitoring/touch-log';
import { useTheme } from '@/theme/theme-provider';

import type { FixCell } from '../fix/fix-view';
import type { RoundView } from '../round-view';
import type { RoundPhaseName } from '../use-round-phase';
import { RankList } from './rank-list';

export const PlayerList = memo(function PlayerList({
  view,
  phase,
  bottom,
  editing,
  editInstant,
  rowHeight,
  editRowHeight,
  cells,
  onStep,
}: {
  view: RoundView;
  phase: RoundPhaseName;
  bottom: number;
  editing: boolean;
  editInstant: boolean;
  rowHeight: number;
  editRowHeight: number;
  cells: readonly FixCell[];
  onStep: (ball: string, delta: -1 | 1) => void;
}) {
  const theme = useTheme();
  const copy = useCopy();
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
  // The steppers stay mounted once the round is on, so they can fade both ways.
  const rows = useMemo(() => {
    if (phase === 'wait') return view.rows;
    const byBall = new Map(cells.map((cell) => [cell.ball, cell]));
    return view.rows.map((row) => {
      const cell = byBall.get(row.key);
      const editor = cell ? (
        <ScoreStepper
          strokes={cell.strokes}
          value={cell.value}
          sensed={cell.sensed}
          min={cell.limits.min}
          max={cell.limits.max}
          editable={cell.limits.editable}
          onStep={(delta) => onStep(cell.ball, delta)}
          accessibilityLabel={cell.accessibilityLabel}
          name={cell.name}
        />
      ) : undefined;
      return editing ? { ...row, done: false, bold: false, editor } : { ...row, editor };
    });
  }, [cells, editing, onStep, phase, view.rows]);
  return (
    <Animated.View
      ref={rectRef('list')}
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
        title={copy.round.players}
        column={copy.round.strokes}
        rows={rows}
        active={visible ? view.activeRow : null}
        editing={editing}
        editInstant={editInstant}
        rowHeight={rowHeight}
        editRowHeight={editRowHeight}
        accessibilityLabel={copy.round.playersLabel(view.hole, view.status !== 'notStarted')}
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
