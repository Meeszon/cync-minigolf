import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { ScanWindow } from '@/components/camera/scan-window';
import { useCamera } from '@/components/camera/use-camera';
import { Ground } from '@/components/ground';
import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced, FadeSwapView, haptics } from '@/components/motion';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { useOutOfSight } from '@/components/sheet/use-out-of-sight';
import { ThemedText } from '@/components/themed-text';
import { useOrder } from '@/order/app-order';
import { tableFrom } from '@/order/table-code';
import { useTheme } from '@/theme/theme-provider';

import { scannerLayout as layout } from './order-scanner-layout';
import { scannerView, type ScannerFind } from './table-scanner-view';
import { useForeground } from './use-foreground';

const noop = () => undefined;

interface TableScannerProps {
  open: boolean;
  onClose: () => void;
}

/** A layer over Order that sets the table from the code on it. */
export function TableScanner({ open, onClose }: TableScannerProps) {
  const { away, visit } = useOutOfSight(open, layout.slide);
  const shown = useLayerMotion(open);
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.layer, shown]}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityViewIsModal={open}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      testID="table-scanner"
    >
      {away ? null : <Scanner key={visit} open={open} onClose={onClose} />}
    </Animated.View>
  );
}

function Scanner({ open, onClose }: TableScannerProps) {
  const copy = useCopy();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const setTable = useOrder((s) => s.setTable);
  const camera = useCamera(noop, noop);
  const foreground = useForeground();
  const [find, setFind] = useState<ScannerFind>({ kind: 'looking' });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const view = scannerView(find);
  const cameraOn = open && foreground && camera.access === 'granted';
  const size = Math.min(layout.windowMax, width - layout.windowSides);
  const windowTop = useHeaderBottom() + layout.windowTop;
  const below = windowTop + size;

  const close = () => {
    clearTimeout(timer.current);
    onClose();
  };
  const scanned = (data: string) => {
    if (find.kind === 'found') return;
    const table = tableFrom(data);
    clearTimeout(timer.current);
    if (table === null) {
      setFind({ kind: 'notTable' });
      timer.current = setTimeout(() => setFind({ kind: 'looking' }), layout.notTableHold);
      return;
    }
    setFind({ kind: 'found', table });
    setTable(table);
    haptics.tap();
    timer.current = setTimeout(onClose, layout.foundHold);
  };

  return (
    <>
      <Ground />
      <ScreenHeader
        left={<RoundIconButton icon="dismiss" label={copy.common.close} onPress={close} />}
        title={copy.order.scanner.title}
      />
      <View style={[styles.window, { top: windowTop }]}>
        <ScanWindow
          size={size}
          cameraOn={cameraOn}
          access={camera.access}
          locked={view.found}
          scanning={open && !view.found}
          active={cameraOn}
          lockTravel={layout.lockTravel}
          onEnable={camera.enable}
          onScanned={scanned}
        />
      </View>
      <FadeSwapView shown={!view.found} style={[styles.line, { top: below + layout.lineGap }]}>
        <ThemedText
          variant="body"
          color={theme.colors.textSecondary}
          accessibilityLiveRegion="polite"
          style={styles.centre}
        >
          {view.line}
        </ThemedText>
      </FadeSwapView>
      <Found shown={view.found} table={view.table} top={below + layout.foundGap} />
    </>
  );
}

function Found({ shown, table, top }: { shown: boolean; table: string; top: number }) {
  const copy = useCopy();
  const theme = useTheme();
  const style = useFoundMotion(shown);
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      accessibilityLiveRegion="polite"
      style={[styles.found, { top }, style]}
    >
      <View
        style={[
          styles.pill,
          {
            borderRadius: theme.radii.pill,
            backgroundColor: theme.colors.primaryFill,
            boxShadow: theme.buttonShadow,
          },
        ]}
      >
        <Icon name="mapPin" size={layout.pillIcon} color={theme.colors.ink} />
        <ThemedText variant="header" color={theme.colors.ink}>
          {table}
        </ThemedText>
      </View>
      <ThemedText variant="momentLine" color={theme.colors.textSecondary}>
        {copy.order.scanner.found}
      </ThemedText>
    </Animated.View>
  );
}

// Opacity, and a rise; Reduce Motion: opacity only.
function useLayerMotion(open: boolean) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0);
  const y = useSharedValue<number>(layout.rise);
  useEffect(() => {
    const easing = bezier(motion.easing.out);
    opacity.set(withTiming(open ? 1 : 0, { ...evenWhenReduced, duration: layout.fade }));
    y.set(
      withTiming(open || reduceMotion ? 0 : layout.rise, {
        ...evenWhenReduced,
        duration: reduceMotion ? 0 : layout.slide,
        easing,
      }),
    );
  }, [motion, open, opacity, reduceMotion, y]);
  return useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: y.get() }],
  }));
}

function useFoundMotion(shown: boolean) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0);
  const p = useSharedValue(0);
  useEffect(() => {
    opacity.set(withTiming(shown ? 1 : 0, { ...evenWhenReduced, duration: layout.fade }));
    p.set(
      withTiming(shown ? 1 : 0, {
        ...evenWhenReduced,
        duration: layout.slide,
        easing: bezier(motion.easing.out),
      }),
    );
  }, [motion, opacity, p, shown]);
  const travel = reduceMotion ? 0 : 1;
  return useAnimatedStyle(() => {
    const left = (1 - p.get()) * travel;
    return {
      opacity: opacity.get(),
      transform: [
        { translateY: left * layout.foundFrom },
        { scale: 1 - left * (1 - layout.foundScale) },
      ],
    };
  });
}

const styles = StyleSheet.create({
  layer: {
    zIndex: 10,
  },
  window: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  line: {
    position: 'absolute',
    left: layout.lineInset,
    right: layout.lineInset,
  },
  centre: {
    textAlign: 'center',
  },
  found: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: layout.foundLineGap,
  },
  pill: {
    height: layout.pillHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: layout.pillPadLeft,
    paddingRight: layout.pillPadRight,
  },
});
