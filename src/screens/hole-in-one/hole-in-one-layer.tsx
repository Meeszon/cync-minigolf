import { memo, useCallback, useImperativeHandle, type Ref, type RefObject } from 'react';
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

export interface HoleInOneHandle {
  /** As a tap on Keep playing; nothing until the coupon has landed. */
  keepPlaying: () => void;
}

interface HoleInOneLayerProps {
  handle?: Ref<HoleInOneHandle>;
  moment: PlayingMoment | null;
  dial: RefObject<BallDialHandle | null>;
  art: BallArt | null;
  layout: MomentLayout;
  /** The ball is not given back on the tee (Results comes next). */
  roundOver: boolean;
  onStep: MomentStepHandler;
  /** Order your drink: Order comes in at once, over the moment as it goes. */
  onOrder?: () => void;
  /** A page is over the round: no haptics. */
  covered?: boolean;
}

/** The Hole in one moment over the whole round screen, driven by one UI-thread clock. */
export const HoleInOneLayer = memo(function HoleInOneLayer({
  handle,
  moment,
  dial,
  art,
  layout,
  roundOver,
  onStep,
  onOrder,
  covered = false,
}: HoleInOneLayerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const { run, tappable, passed, report, takeTap } = useMomentRun(moment, dial, onStep);
  const { clock, backAt, ordered, handed, pose, times, markBack } = useMomentClock(run, {
    layout,
    roundOver,
    covered,
    report,
  });

  const putAway = useCallback(
    (then: 'play' | 'order') => {
      const id = takeTap();
      if (id === null) return;
      const toOrder = then === 'order' && onOrder !== undefined;
      markBack(toOrder);
      onStep(id, toOrder ? 'ordered' : 'back');
      if (toOrder) onOrder();
    },
    [takeTap, markBack, onStep, onOrder],
  );
  const keepPlaying = useCallback(() => putAway('play'), [putAway]);
  const orderDrink = useCallback(() => putAway('order'), [putAway]);
  useImperativeHandle(
    handle,
    () => ({
      keepPlaying: () => {
        if (tappable) keepPlaying();
      },
    }),
    [tappable, keepPlaying],
  );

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
        // Fresh per moment: with unchanged props the idle canvas never drew a later one's motion.
        key={run?.id ?? 'idle'}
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
          ordered={ordered}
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
          // Never the player's colour: it read badly on the phone.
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
          onKeepPlaying={keepPlaying}
          onOrder={orderDrink}
        />
      ) : null}
    </View>
  );
});
