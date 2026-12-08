import { useState, type ReactNode, type Ref } from 'react';
import { StyleSheet, Text, View, type HostInstance, type TextStyle } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { SHARE } from './share-layout';
import { rowSum, type ShareRow, type ShareTable, type ShareView } from './share-view';

const P = SHARE.paper;

/** The paper card; only `inner` is captured, so `overlay` (controls) stays out of the image. */
export function Paper({
  paperRef,
  children,
  overlay,
}: {
  paperRef?: Ref<HostInstance>;
  children: ReactNode;
  overlay?: ReactNode;
}) {
  return (
    <View style={styles.outer}>
      <View ref={paperRef} collapsable={false} style={styles.inner}>
        {children}
        <Perforation />
      </View>
      {overlay}
    </View>
  );
}

function Perforation() {
  const { holes } = P;
  const count = Math.ceil(SHARE.card.width / holes.spacing);
  return (
    <Svg
      width={SHARE.card.width}
      height={holes.height}
      style={styles.perforation}
      pointerEvents="none"
    >
      {Array.from({ length: count }, (_, i) => (
        <Circle
          key={i}
          cx={holes.spacing / 2 + i * holes.spacing}
          cy={holes.y}
          r={holes.radius}
          fill={holes.color}
        />
      ))}
    </Svg>
  );
}

export function PaperBody({ children }: { children: ReactNode }) {
  return <View style={styles.body}>{children}</View>;
}

export function usePaperText() {
  const theme = useTheme();
  const ink = theme.colors.ink;
  const t = theme.text;
  return {
    ink,
    brand: { ...t.heading, fontSize: 12, lineHeight: 14, letterSpacing: 0.72, color: ink },
    meta: { ...t.gridLabel, color: ink, opacity: 0.8 },
    headline: {
      large: { ...t.heading, color: ink },
      medium: { ...t.heading, fontSize: 20, lineHeight: 24, color: ink },
      small: { ...t.heading, fontSize: 18, lineHeight: 22, color: ink },
    },
    name: { ...t.listName, fontSize: 15, lineHeight: 20, color: ink },
    place: { ...t.gridLabel, color: ink, opacity: 0.7 },
    total: { ...t.listValue, color: ink },
    cell: { ...t.gridLabel, color: ink },
    cellName: { ...t.chartAxisBold, color: ink },
    cellTotal: { ...t.gridLabelBold, color: ink },
  };
}

export function PaperHead({ view }: { view: ShareView }) {
  const theme = useTheme();
  const text = usePaperText();
  const mark = theme.venue.brand.ball.seatMark;
  const height = mark.box.width / mark.box.height > 1.2 ? P.logoWide : P.logo;
  const width = (height * mark.box.width) / mark.box.height;
  return (
    <View style={styles.head}>
      <View style={styles.brand}>
        <Svg
          width={width}
          height={height}
          viewBox={`${mark.box.x} ${mark.box.y} ${mark.box.width} ${mark.box.height}`}
        >
          {mark.paths.map((p, i) => (
            <Path key={i} d={p.d} fill={text.ink} fillRule={p.evenOdd ? 'evenodd' : 'nonzero'} />
          ))}
        </Svg>
        <Text style={text.brand}>{view.brand}</Text>
      </View>
      <Text style={text.meta}>{view.date}</Text>
    </View>
  );
}

export function DashedRule() {
  return (
    <Svg width="100%" height={1} pointerEvents="none">
      <Line
        x1={0}
        y1={0.5}
        x2="100%"
        y2={0.5}
        stroke={P.rule}
        strokeWidth={1}
        strokeDasharray="3 3"
      />
    </Svg>
  );
}

export function TotalsList({
  rows,
  rowHeight = P.row,
  fontSize,
  top = P.listTop,
}: {
  rows: readonly ShareRow[];
  rowHeight?: number;
  fontSize?: number;
  top?: number;
}) {
  const text = usePaperText();
  const size: TextStyle | null = fontSize ? { fontSize, lineHeight: fontSize + 4 } : null;
  return (
    <View style={{ marginTop: top }}>
      <DashedRule />
      {rows.map((r) => (
        <View key={r.ball}>
          <View style={[styles.row, { height: rowHeight - 1 }]}>
            <Text style={[text.place, styles.place]}>{r.place}</Text>
            <View style={[styles.dot, { backgroundColor: r.fill, borderColor: text.ink }]} />
            <Text style={[text.name, size, styles.name]} numberOfLines={1}>
              {r.name}
            </Text>
            <Total value={r.total} circled={r.winner} style={[text.total, size]} />
          </View>
          <DashedRule />
        </View>
      ))}
    </View>
  );
}

function Total({
  value,
  circled,
  style,
}: {
  value: number;
  circled: boolean;
  style: (TextStyle | null)[];
}) {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const ringW = box ? box.width + 18 : 0;
  const ringH = box ? box.height + 16 : 0;
  return (
    <View
      onLayout={(e) =>
        setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })
      }
    >
      <Text style={[...style, styles.tabular]}>{value}</Text>
      {circled && box ? (
        <Svg
          width={ringW}
          height={ringH}
          style={[styles.ring, { left: -9, top: -8, transform: [{ rotate: '-6deg' }] }]}
          pointerEvents="none"
        >
          <Ellipse
            cx={ringW / 2}
            cy={ringH / 2}
            rx={ringW / 2 - 1}
            ry={ringH / 2 - 1}
            stroke={P.mark}
            strokeWidth={2}
            fill="none"
          />
        </Svg>
      ) : null}
    </View>
  );
}

export function PaperGrid({ view, table }: { view: ShareView; table: ShareTable }) {
  const text = usePaperText();
  const G = P.grid;
  const big = table.big;
  const size: TextStyle | null = big ? { fontSize: 14, lineHeight: 20 } : null;
  const pad = big ? G.padBig : G.pad;
  const one = big ? G.oneBig : G.one;
  const nameWidth = big ? G.nameBig : G.name;
  return (
    <View style={styles.grid}>
      <View style={[styles.gridRow, { paddingVertical: pad }]}>
        <Text style={[text.cell, size, styles.dim, styles.nameCell, { width: nameWidth }]}>
          Hole
        </Text>
        {table.holes.map((h) => (
          <Text key={h} style={[text.cell, size, styles.dim, styles.cell]}>
            {h}
          </Text>
        ))}
        <Text style={[text.cell, size, styles.dim, styles.cell, { width: G.total, flex: 0 }]}>
          {table.last ? 'Tot' : 'Out'}
        </Text>
      </View>
      <DashedRule />
      {view.rows.map((r) => (
        <View key={r.ball} style={r.you ? { backgroundColor: P.youRow } : null}>
          <View style={[styles.gridRow, { paddingVertical: pad }]}>
            <Text
              style={[text.cellName, size, styles.nameCell, { width: nameWidth }]}
              numberOfLines={1}
            >
              {r.name}
            </Text>
            {r.cells.slice(table.from, table.from + table.holes.length).map((c, i) => (
              <View key={i} style={styles.cellBox}>
                {c.holeInOne ? (
                  <View style={[styles.one, { width: one, height: one, borderRadius: one / 2 }]}>
                    <Text style={[text.cell, size, styles.oneText]}>1</Text>
                  </View>
                ) : (
                  // OPEN: Skipped hole on the share grid.
                  <Text style={[text.cell, size, styles.tabular]}>{c.strokes ?? '–'}</Text>
                )}
              </View>
            ))}
            <Text
              style={[
                text.cellTotal,
                size,
                styles.cell,
                styles.tabular,
                { width: G.total, flex: 0 },
              ]}
            >
              {rowSum(r, table)}
            </Text>
          </View>
          <DashedRule />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: SHARE.card.width,
    borderTopLeftRadius: P.radiusTop,
    borderTopRightRadius: P.radiusTop,
    borderBottomLeftRadius: P.radiusBottom,
    borderBottomRightRadius: P.radiusBottom,
    boxShadow: P.shadow,
  },
  inner: {
    width: SHARE.card.width,
    backgroundColor: P.fill,
    borderTopLeftRadius: P.radiusTop,
    borderTopRightRadius: P.radiusTop,
    borderBottomLeftRadius: P.radiusBottom,
    borderBottomRightRadius: P.radiusBottom,
    overflow: 'hidden',
  },
  perforation: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  body: {
    paddingTop: P.padTop,
    paddingHorizontal: P.padX,
    paddingBottom: P.padBottom,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: P.rowGap,
  },
  place: {
    width: P.place,
    textAlign: 'center',
  },
  dot: {
    width: P.dot,
    height: P.dot,
    borderRadius: P.dot / 2,
    borderWidth: P.dotRing,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  ring: {
    position: 'absolute',
  },
  grid: {
    marginTop: P.listTop,
    marginHorizontal: -P.grid.bleed,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dim: {
    opacity: 0.7,
  },
  nameCell: {
    paddingLeft: P.grid.bleed,
  },
  cell: {
    flex: 1,
    textAlign: 'center',
  },
  cellBox: {
    flex: 1,
    alignItems: 'center',
  },
  one: {
    backgroundColor: P.mark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oneText: {
    color: '#FFFFFF',
  },
});
