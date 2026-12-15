import {
  createContext,
  type ComponentRef,
  useCallback,
  useContext,
  useRef,
  type ReactElement,
  type RefObject,
} from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { maskGradient, maskStyle, paintMask, type MaskLayer } from '@/components/css-mask';

import { edgeFades, scoresLayout, type ScoreGridMetrics } from './score-grid-layout';

const MaskTarget = createContext<RefObject<ComponentRef<typeof View> | null> | null>(null);

/**
 * The web has no mask views, so the mask becomes a CSS mask on the content: either a plain View
 * whose backgroundImage is the mask, or a mask part that paints itself onto `MaskTarget`.
 */
export function MaskedView({
  maskElement,
  style,
  children,
  ...props
}: ViewProps & { maskElement: ReactElement }) {
  const node = useRef<ComponentRef<typeof View>>(null);
  const still = stillMask(maskElement);
  return (
    <View ref={node} {...props} style={[style, still !== null && maskStyle(still)]}>
      {children}
      {still === null && <MaskTarget.Provider value={node}>{maskElement}</MaskTarget.Provider>}
    </View>
  );
}

function stillMask(element: ReactElement): string | null {
  if (element.type !== View) return null;
  const image = StyleSheet.flatten((element.props as ViewProps).style)?.backgroundImage;
  return typeof image === 'string' ? image : null;
}

/** Fades the scrolling columns at the card's edges, and the tiles at the hole numbers. */
export function EdgeMask({ x, metrics }: { x: SharedValue<number>; metrics: ScoreGridMetrics }) {
  const target = useContext(MaskTarget);
  const { fadeStart, fadeEnd } = scoresLayout;
  const { maxScroll } = metrics;
  const paint = useCallback(
    (start: number, end: number) => paintMask(target?.current, edgeLayers(metrics, start, end)),
    [target, metrics],
  );
  useAnimatedReaction(
    () => edgeFades(x.get(), maxScroll, { start: fadeStart, end: fadeEnd }),
    (f) => scheduleOnRN(paint, f.start, f.end),
    [paint, maxScroll, fadeStart, fadeEnd],
  );
  return null;
}

/** The three strips of the native mask, each a row: hidden lead, start fade, whole, end fade. */
function edgeLayers(metrics: ScoreGridMetrics, start: number, end: number): MaskLayer[] {
  const { fadeStart, fadeEnd, headHeight, holeColumn } = scoresLayout;
  const strip = (lead: number, top: number, height?: number): MaskLayer => ({
    image: maskGradient(90, [
      [lead, 0],
      [lead, 1 - start],
      [lead + fadeStart, 1],
      [`calc(100% - ${fadeEnd}px)`, 1],
      ['100%', 1 - end],
    ]),
    size: height === undefined ? '100% 100%' : `100% ${height}px`,
    position: `0 ${top}px`,
  });
  return [
    strip(0, 0, headHeight),
    strip(holeColumn, headHeight, metrics.boxHeight),
    strip(0, headHeight + metrics.boxHeight),
  ];
}
