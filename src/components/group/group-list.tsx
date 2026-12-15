import { useEffect } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import type { BallArt } from '@/components/ball';
import { GlideSwapView, useGlideSwap, type GlideDirection } from '@/components/motion';
import { TitleBlock } from '@/components/screen/title-block';
import { useTheme } from '@/theme/theme-provider';

import type { GroupGeometry } from './group-geometry';
import { GROUP_IN, GROUP_LAYOUT } from './group-layout';
import type { GroupListCopy, GroupRow } from './group-rows';
import { SeatRow } from './seat-row';
import type { useGroupNames } from './use-group-names';
import { useListLift } from './use-list-lift';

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
