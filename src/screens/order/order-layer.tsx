import { memo, useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced, GlideProvider, type GlideScreen } from '@/components/motion';
import { closeOrder, closeOrderToStats, orderPage, useOrderPage } from '@/navigation/order-page';
import { pageCentre } from '@/navigation/page-centre';
import { setScoresShown } from '@/navigation/round-page';
import { useRound } from '@/round/app-round';
import { motion } from '@/theme/motion';

import { preloadItemPhotos } from './item-picture';
import { LayerShown } from './layer-shown';
import { OrderScreen } from './order-screen';

const PRELOAD_AFTER_MS = 600;

function openScores() {
  setScoresShown(true);
  closeOrder();
}

function backToScreen() {
  setScoresShown(false);
  closeOrder();
}

export function OrderLayer() {
  const built = useOrderPage((s) => s.built);
  useEffect(() => {
    const timer = setTimeout(preloadItemPhotos, PRELOAD_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return built ? <Layer /> : null;
}

function Layer() {
  const open = useOrderPage((s) => s.open);
  const glide = useLayerGlide(open);
  const fade = useLayerFade(open);

  // Put away at opacity 0, not display none: that unmounts its native views, rebuilt on each open.
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.layer, fade]}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityViewIsModal={open}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <LayerShown value={open}>
        <GlideProvider value={glide}>
          <OrderPage />
        </GlideProvider>
      </LayerShown>
    </Animated.View>
  );
}

const OrderPage = memo(function OrderPage() {
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const enteredRound = useRound((s) => s.enteredRound);
  const centre = useMemo(
    () => pageCentre({ round, game, enteredRound }),
    [enteredRound, game, round],
  );
  return (
    <OrderScreen
      centre={centre}
      onBack={backToScreen}
      onStats={closeOrderToStats}
      onScores={openScores}
    />
  );
});

const fadeDuration = (reduced: boolean) => (reduced ? motion.glideReduced.in : motion.glide.in);

function useLayerFade(open: boolean) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.set(
      withTiming(open ? 1 : 0, {
        ...evenWhenReduced,
        duration: fadeDuration(reduceMotion),
        easing: bezier(motion.easing.out),
      }),
    );
  }, [opacity, open, reduceMotion]);
  return useAnimatedStyle(() => ({ opacity: opacity.get() }));
}

function useLayerGlide(open: boolean): GlideScreen {
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(0);
  const gone = useSharedValue(0);
  const inDir = useSharedValue(-1);
  const outDir = useSharedValue(1);
  const arrivals = useSharedValue(0);
  useEffect(() => {
    const { glide, glideReduced } = motion;
    const easing = bezier(motion.easing.out);
    if (open) {
      arrivals.set((n) => n + 1);
      gone.set(0);
      shown.set(0);
      shown.set(
        withTiming(1, {
          ...evenWhenReduced,
          duration: reduceMotion ? glideReduced.in : glide.in,
          easing,
        }),
      );
    } else {
      gone.set(
        withTiming(1, {
          ...evenWhenReduced,
          duration: reduceMotion ? glideReduced.out : glide.out,
          easing,
        }),
      );
    }
  }, [arrivals, gone, open, reduceMotion, shown]);
  return useMemo(
    () => ({
      shown,
      gone,
      inDir,
      outDir,
      arrivals,
      reduceMotion,
      isAway: () => !orderPage.getState().open,
      go: (_dir, navigate) => navigate(),
      cover: () => undefined,
      uncover: () => undefined,
    }),
    [arrivals, gone, inDir, outDir, reduceMotion, shown],
  );
}

const styles = StyleSheet.create({
  layer: {
    zIndex: 10,
  },
});
