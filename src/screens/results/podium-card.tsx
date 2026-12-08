import {
  createRef,
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Pressable, StyleSheet, View, type HostInstance } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BallDot } from '@/components/ball/ball-dot';
import { bezier, haptics, useSharedValues } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { measureDisc, measureView, type DiscSpots } from './carry';
import { Crown } from './crown';
import type { FireworkHole } from './fireworks';
import { RESULTS } from './results-layout';
import { podiumSaid, restSaid, type PodiumColumn, type PodiumView } from './results-view';

export interface PodiumCardHandle {
  reveal(): number;
  show(): void;
  discs(): Promise<DiscSpots>;
  crown(): Promise<{ x: number; y: number } | null>;
  holes(): Promise<FireworkHole[]>;
}

interface PodiumCardProps {
  view: PodiumView;
  headline: string;
  carried: SharedValue<boolean>;
  reduceMotion: boolean;
  onReplay: () => void;
}

function seqOf(column: PodiumColumn, columns: number): number {
  const place = Math.min(column.player.place, 3);
  return columns === 2 ? (place === 1 ? 1 : 0) : 3 - place;
}

export const PodiumCard = forwardRef<PodiumCardHandle, PodiumCardProps>(function PodiumCard(
  { view, headline, carried, reduceMotion, onReplay },
  ref,
) {
  const theme = useTheme();
  const { podium: P } = RESULTS;
  // The screen arrives with the reveal, so the podium is first drawn where the reveal starts.
  const before = reduceMotion ? 1 : 0;
  const blocks = useSharedValues([before, before, before]);
  const faces = useSharedValues([before, before, before]);
  const crownIn = useSharedValue(before);
  const head = useSharedValue(before);
  const shine = useSharedValue(0);

  const [faceRefs] = useState(() => [0, 1, 2].map(() => createRef<HostInstance>()));
  const [blockRefs] = useState(() => [0, 1, 2].map(() => createRef<HostInstance>()));
  const crownRef = useRef<HostInstance>(null);
  const baseRef = useRef<HostInstance>(null);
  const restRef = useRef<HostInstance>(null);
  const restDots = useRef(new Map<string, HostInstance | null>());

  useImperativeHandle(ref, () => ({
    reveal() {
      const all = [...blocks, ...faces, crownIn, head, shine];
      all.forEach((v) => cancelAnimation(v));
      shine.set(0);
      if (reduceMotion) {
        [...blocks, ...faces, crownIn, head].forEach((v) => v.set(1));
        haptics.success();
        return 0;
      }
      const out = bezier(theme.motion.easing.out);
      const grow = bezier(P.grow);
      let end = 0;
      view.columns.forEach((column, i) => {
        const tb = P.start + seqOf(column, view.columns.length) * P.step;
        const tf = tb + P.faceAfter;
        blocks[i].set(0);
        // The places below first land softly; the winner's moment is the crown.
        const soft = !column.winner;
        blocks[i].set(
          withDelay(
            tb,
            withTiming(1, { duration: P.blockGrow, easing: grow }, (done) => {
              if (done && soft) scheduleOnRN(haptics.soft);
            }),
          ),
        );
        faces[i].set(0);
        faces[i].set(withDelay(tf, withTiming(1, { duration: P.faceIn, easing: out })));
        if (column.winner) end = Math.max(end, tf + P.crownAfter + P.crownIn);
      });
      crownIn.set(0);
      crownIn.set(
        withDelay(
          end - P.crownIn,
          withTiming(1, { duration: P.crownIn, easing: out }, (done) => {
            if (done) scheduleOnRN(haptics.success);
          }),
        ),
      );
      head.set(0);
      head.set(withDelay(end, withTiming(1, { duration: P.headIn, easing: out })));
      shine.set(
        withDelay(
          end + P.shineAfter,
          withTiming(1, { duration: P.shine, easing: bezier(P.shineCurve) }),
        ),
      );
      return end + P.fireworksAfter;
    },
    show() {
      [...blocks, ...faces, crownIn, head, shine].forEach((v) => cancelAnimation(v));
      [...blocks, ...faces, crownIn, head].forEach((v) => v.set(1));
      shine.set(0);
    },
    async discs() {
      const spots: DiscSpots = {};
      await Promise.all([
        ...view.columns.map(async (c, i) => {
          const spot = await measureDisc(
            faceRefs[i],
            c.ring,
            theme.text.podiumInitial.fontSize ?? 24,
          );
          if (spot) spots[c.player.ball] = spot;
        }),
        ...view.rest.map(async (p) => {
          const spot = await measureDisc(
            { current: restDots.current.get(p.ball) ?? null },
            RESULTS.dot.ring,
            theme.text.initial.fontSize ?? 12,
          );
          if (spot) spots[p.ball] = spot;
        }),
      ]);
      return spots;
    },
    async crown() {
      const box = await measureView(crownRef);
      return box && { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    },
    async holes() {
      const boxes = await Promise.all([
        ...view.columns.map((_, i) => measureView(blockRefs[i])),
        measureView(baseRef),
        measureView(restRef),
      ]);
      return boxes.flatMap((b, i) => {
        if (!b) return [];
        const radius =
          i < view.columns.length
            ? P.blockRadius
            : i === view.columns.length
              ? P.baseRadius
              : P.listRadius;
        return [{ x: b.x, y: b.y, width: b.width, height: b.height, radius }];
      });
    },
  }));

  const headStyle = useRise(head, P.rise);
  const crownStyle = useAnimatedStyle(() => ({
    opacity: crownIn.get(),
    transform: [{ translateY: (1 - crownIn.get()) * -P.crownDrop }],
  }));
  // Tied winners share the crown's look; one is measured for the fireworks.
  const crownedColumn = view.columns.findIndex((c) => c.winner);

  return (
    <View style={styles.card}>
      <Animated.View style={headStyle}>
        <ThemedText
          variant="stepHeading"
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[styles.centre, { marginTop: RESULTS.headingTop }]}
        >
          {headline}
        </ThemedText>
      </Animated.View>
      <View style={styles.grow} />
      <View>
        <View style={[styles.row, { gap: P.gap }]} accessibilityLabel="Podium">
          {view.columns.map((column, i) => {
            const withCrown = i === crownedColumn;
            return (
              <Column
                key={column.player.ball}
                column={column}
                crownWidth={view.crownWidth}
                crownRef={withCrown ? crownRef : undefined}
                crownStyle={crownStyle}
                shine={shine}
                block={blocks[i]}
                face={faces[i]}
                faceRef={faceRefs[i]}
                blockRef={blockRefs[i]}
                carried={carried}
              />
            );
          })}
        </View>
        <View
          ref={baseRef}
          style={[
            styles.base,
            {
              height: P.baseHeight,
              marginHorizontal: -P.baseOut,
              borderRadius: P.baseRadius,
              boxShadow: P.baseShadow,
            },
          ]}
        />
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Replay the podium"
          onPress={onReplay}
        />
      </View>
      {view.rest.length > 0 ? (
        <View
          ref={restRef}
          accessibilityLabel="Rest of the group"
          style={[
            styles.rest,
            {
              marginTop: P.restTop,
              padding: P.restPad,
              borderRadius: P.listRadius,
              backgroundColor: theme.colors.listBox,
            },
          ]}
        >
          {view.rest.map((p) => (
            <View
              key={p.ball}
              accessible
              accessibilityLabel={restSaid(p)}
              style={[
                styles.restRow,
                { height: view.rowHeight, gap: P.restGap, paddingHorizontal: P.restRowPad },
              ]}
            >
              <ThemedText variant="status" style={[styles.restNumber, { width: P.restNumber }]}>
                {String(p.place)}
              </ThemedText>
              <CarriedDot carried={carried} dotRef={(v) => void restDots.current.set(p.ball, v)}>
                <BallDot color={p.fill} initial={p.initial} size={RESULTS.dot.size} ring />
              </CarriedDot>
              <ThemedText variant="listName" numberOfLines={1} style={styles.restName}>
                {p.name}
              </ThemedText>
              <ThemedText variant="listName" style={styles.tabular}>
                {String(p.total)}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.grow} />
    </View>
  );
});

function useRise(p: SharedValue<number>, rise: number) {
  return useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: (1 - p.get()) * rise }],
  }));
}

export function CarriedDot({
  carried,
  dotRef,
  children,
}: {
  carried: SharedValue<boolean>;
  dotRef: (view: HostInstance | null) => void;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => ({ opacity: carried.get() ? 0 : 1 }));
  return (
    <Animated.View ref={dotRef} style={style}>
      {children}
    </Animated.View>
  );
}

function Column({
  column,
  crownWidth,
  crownRef,
  crownStyle,
  shine,
  block,
  face,
  faceRef,
  blockRef,
  carried,
}: {
  column: PodiumColumn;
  crownWidth: number;
  crownRef?: RefObject<HostInstance | null>;
  crownStyle: ReturnType<typeof useAnimatedStyle>;
  shine: SharedValue<number>;
  block: SharedValue<number>;
  face: SharedValue<number>;
  faceRef: RefObject<HostInstance | null>;
  blockRef: RefObject<HostInstance | null>;
  carried: SharedValue<boolean>;
}) {
  const theme = useTheme();
  const { podium: P } = RESULTS;
  const { player } = column;
  const rise = useRise(face, P.rise);
  const faceStyle = useAnimatedStyle(() => ({
    opacity: carried.get() ? 0 : face.get(),
    transform: [{ translateY: (1 - face.get()) * P.rise }],
  }));
  // A wipe from the bottom: the window slides up while the block inside stays put.
  const wipeWindow = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - block.get()) * column.height }],
  }));
  const wipeContent = useAnimatedStyle(() => ({
    transform: [{ translateY: -(1 - block.get()) * column.height }],
  }));
  const crownHeight = Math.round((crownWidth * 28) / 36);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={podiumSaid(player)}
      style={[styles.column, { width: column.width }]}
    >
      {column.winner ? (
        <Animated.View
          ref={crownRef}
          style={[{ width: crownWidth, height: crownHeight, marginBottom: P.crownGap }, crownStyle]}
        >
          <Crown width={crownWidth} shine={shine} />
        </Animated.View>
      ) : null}
      <Animated.View ref={faceRef} style={faceStyle}>
        <BallDot
          color={player.fill}
          initial={player.initial}
          size={column.face}
          ring
          ringWidth={column.ring}
          glyph="podiumInitial"
          shadow={column.winner ? P.winnerShadow : P.faceShadow}
        />
      </Animated.View>
      <Animated.View style={[styles.words, rise]}>
        <ThemedText
          variant="listName"
          numberOfLines={1}
          style={[styles.centre, { marginTop: P.nameTop }]}
        >
          {player.name}
        </ThemedText>
        <ThemedText
          variant="status"
          style={[styles.centre, styles.tabular, { marginTop: P.scoreTop }]}
        >
          {String(player.total)}
        </ThemedText>
      </Animated.View>
      <View
        ref={blockRef}
        style={[styles.blockClip, { marginTop: P.blockTop, height: column.height }]}
      >
        <Animated.View style={[styles.wipe, wipeWindow]}>
          <Animated.View
            style={[
              styles.block,
              wipeContent,
              {
                height: column.height,
                paddingTop: column.pad,
                borderTopLeftRadius: P.blockRadius,
                borderTopRightRadius: P.blockRadius,
                backgroundColor: column.winner ? theme.colors.highlight : theme.colors.listBox,
              },
            ]}
          >
            <ThemedText variant={column.number === 48 ? 'podiumFirst' : 'podiumPlace'}>
              {String(player.place)}
            </ThemedText>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
  },
  grow: {
    flexGrow: 1,
    minHeight: RESULTS.minGrow,
  },
  centre: {
    textAlign: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  column: {
    flexShrink: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  words: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  blockClip: {
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  wipe: {
    flex: 1,
    overflow: 'hidden',
  },
  block: {
    alignItems: 'center',
  },
  base: {
    backgroundColor: 'rgba(0,0,0,0.24)',
  },
  rest: {},
  restRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  restNumber: {
    textAlign: 'center',
  },
  restName: {
    flex: 1,
    minWidth: 0,
  },
});
