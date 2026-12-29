import { useState, type ReactNode, type Ref } from 'react';
import { StyleSheet, View, type HostInstance, type TextStyle } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path } from 'react-native-svg';

import { formatNumber } from '@/format';
import { useTheme } from '@/theme/theme-provider';

import { PaperText } from './paper-text';
import { SHARE } from './share-layout';
import type { ShareRow, ShareView } from './share-view';

const P = SHARE.paper;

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
        <PaperText style={text.brand}>{view.brand}</PaperText>
      </View>
      <PaperText style={text.meta}>{view.date}</PaperText>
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
            <PaperText style={[text.place, styles.place]}>{formatNumber(r.place)}</PaperText>
            <View style={[styles.dot, { backgroundColor: r.fill, borderColor: text.ink }]} />
            <PaperText style={[text.name, size, styles.name]} numberOfLines={1}>
              {r.name}
            </PaperText>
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
      <PaperText style={[...style, styles.tabular]}>{formatNumber(value)}</PaperText>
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
    textAlign: 'left',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  ring: {
    position: 'absolute',
  },
});
