import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useCopy } from '@/copy';

import { RESULTS } from '../results-layout';
import type { BoardLayout, LeaderboardDesign } from './leaderboard-layout';
import type { LeaderboardView } from './leaderboard-view';

const B = RESULTS.board;

interface LeaderboardAxisProps {
  view: LeaderboardView;
  layout: BoardLayout;
  width: number;
  design: LeaderboardDesign;
}

export function LeaderboardAxis({ view, layout, width, design }: LeaderboardAxisProps) {
  const words = useCopy().results.leaderboard;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ height: B.axisHeight, marginTop: B.axisTop }}>
        {layout.ticks.map((t) => (
          <ThemedText
            key={t.label}
            variant="chartAxis"
            color={B.axis}
            style={[styles.tick, { left: t.x - 20 }]}
          >
            {t.label}
          </ThemedText>
        ))}
      </View>
      {design === 'ends' ? (
        <>
          <View style={[styles.ends, { marginTop: B.endsTop }]}>
            <AxisText>{words.worse}</AxisText>
            <AxisText>{words.better}</AxisText>
          </View>
          <AxisText centred>{view.axisLabel}</AxisText>
        </>
      ) : null}
      {design === 'beaten' ? <AxisText centred>{words.fewerIsBetter}</AxisText> : null}
      {design === 'split' ? <Split view={view} layout={layout} width={width} /> : null}
    </View>
  );
}

function Split({ view, layout, width }: Omit<LeaderboardAxisProps, 'design'>) {
  const words = useCopy().results.leaderboard;
  const { beaten, ahead } = view.about;
  const own = layout.bars.find((bar) => bar.side === 'own');
  if (!own) return null;
  const right = own.left + own.width;
  return (
    <>
      <View style={{ height: B.splitLine, marginTop: B.splitTop }}>
        {beaten > 0 ? <View style={[styles.line, { left: 0, width: own.left }]} /> : null}
        {ahead > 0 ? <View style={[styles.line, { left: right, width: width - right }]} /> : null}
      </View>
      <View style={[styles.ends, { marginTop: B.captionTop, gap: B.splitGap }]}>
        <AxisText>{beaten > 0 ? words.beaten(beaten) : ''}</AxisText>
        <AxisText>{ahead > 0 ? words.ahead(ahead) : ''}</AxisText>
      </View>
    </>
  );
}

function AxisText({ children, centred = false }: { children: string; centred?: boolean }) {
  return (
    <ThemedText variant="chartAxis" color={B.caption} style={centred && styles.caption}>
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  tick: {
    position: 'absolute',
    top: 0,
    width: 40,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  ends: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  caption: {
    marginTop: B.captionTop,
    textAlign: 'center',
  },
  line: {
    position: 'absolute',
    top: 0,
    height: B.splitLine,
    borderRadius: B.splitLine / 2,
    backgroundColor: B.base,
  },
});
