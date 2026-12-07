import { memo, useCallback, type RefObject } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { BallArt } from '@/components/ball';
import type { BallDialHandle } from '@/components/dial/ball-dial';
import { useTheme } from '@/theme/theme-provider';

import { CouponActions } from './coupon-actions';
import { CouponRise } from './coupon-rise';
import { holeInOneColors, holeInOneLayout } from './hole-in-one-layout';
import { MomentCanvas } from './moment-canvas';
import { cupCentreY, type MomentLayout } from './moment-plan';
import { MomentTitle } from './moment-title';
import type { PlayingMoment } from './use-hole-in-one';
import { useMomentClock } from './use-moment-clock';
import { useMomentRun, type MomentStepHandler } from './use-moment-run';

interface HoleInOneLayerProps {
  moment: PlayingMoment | null;
  /** The dial lends the ball once it is still, and has it back at the end. */
  dial: RefObject<BallDialHandle | null>;
  art: BallArt | null;
  layout: MomentLayout;
  /** The round is over: the ball is not given back on the tee (Results comes next). */
  roundOver: boolean;
  onStep: MomentStepHandler;
}

/**
 * Hole in one: the moment over the whole round screen (docs/screens/hole-in-one.md). It takes the
 * live ball over from the dial where it stands, opens the hole under it and drops it in; for the
 * round's first one it dims the screen and raises the free-drink coupon out of the hole, for any
 * other it bounces "Hole in one!" up in the venue's text colour. One clock on the UI thread drives
 * every part (moment-plan.ts says where each is at time t); React renders only as it starts, and
 * at each step it reports.
 */
export const HoleInOneLayer = memo(function HoleInOneLayer({
  moment,
  dial,
  art,
  layout,
  roundOver,
  onStep,
}: HoleInOneLayerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const { run, tappable, passed, report, takeTap } = useMomentRun(moment, dial, onStep);
  const { clock, backAt, handed, pose, times, markBack } = useMomentClock(run, {
    layout,
    roundOver,
    report,
  });

  const onBack = useCallback(() => {
    const id = takeTap();
    if (id === null) return;
    markBack();
    onStep(id, 'back');
  }, [takeTap, markBack, onStep]);

  const kind = run?.kind ?? 'later';
  const reduced = run?.reduced ?? false;
  const content = moment?.content;
  const coupon = run !== null && kind === 'coupon';
  const titleTop = coupon
    ? insets.top + holeInOneLayout.titleTop + holeInOneLayout.titleMargin
    : layout.ballY - holeInOneLayout.laterTitleAbove + holeInOneLayout.titleMargin;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={run !== null && !passed ? 'auto' : 'none'}
      accessibilityViewIsModal={coupon}
      importantForAccessibility={run ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!run}
    >
      <MomentCanvas
        clock={clock}
        backAt={backAt}
        reduced={reduced}
        active={run !== null}
        handed={handed}
        pose={pose}
        kind={kind}
        layout={layout}
        art={art}
        content={content}
        width={width}
        height={height}
      />

      {coupon && content ? (
        <CouponRise
          clock={clock}
          backAt={backAt}
          reduced={reduced}
          layout={layout}
          cupY={cupCentreY(layout)}
          width={width}
          height={height}
          print={content.print}
          waitAt={times.waitAt}
        />
      ) : null}

      {run && content ? (
        <MomentTitle
          clock={clock}
          backAt={backAt}
          kind={kind}
          reduced={reduced}
          layout={layout}
          top={titleTop}
          // Never the player's colour (phone check, 6 Dec): white over the coupon's dim, the
          // venue's text colour for a later one.
          color={kind === 'coupon' ? holeInOneColors.onDim : theme.colors.text}
          aceLine={kind === 'later' ? content.aceLine : null}
        />
      ) : null}

      {coupon ? (
        <CouponActions
          clock={clock}
          backAt={backAt}
          reduced={reduced}
          waitAt={times.waitAt}
          subTop={insets.top + holeInOneLayout.subTop}
          bottom={insets.bottom}
          tappable={tappable}
          onBack={onBack}
        />
      ) : null}
    </View>
  );
});
