import { CameraView } from 'expo-camera';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { Icon } from '../icon';
import { bezier } from '../motion';
import { ThemedText } from '../themed-text';

// The corner marks are drawn in the artboard window's units.
const ART = 318;
const CORNERS = [
  { d: 'M22 68 V42 A20 20 0 0 1 42 22 H68', x: 1, y: 1 },
  { d: 'M250 22 H276 A20 20 0 0 1 296 42 V68', x: -1, y: 1 },
  { d: 'M296 250 V276 A20 20 0 0 1 276 296 H250', x: -1, y: -1 },
  { d: 'M68 296 H42 A20 20 0 0 1 22 276 V250', x: 1, y: -1 },
] as const;
const LOCK_TRAVEL = 71;
const FADE = 300;

export type CameraAccess = 'unknown' | 'ask' | 'granted' | 'denied';

interface ScanWindowProps {
  size: number;
  cameraOn: boolean;
  access: CameraAccess;
  locked: boolean;
  /** Not while a code is checked, or while typing. */
  scanning: boolean;
  /** The camera picture runs; off while the window is put away. */
  active: boolean;
  /** How far the corners close on a find, in the artboard window's units. */
  lockTravel?: number;
  onEnable: () => void;
  onScanned: (data: string) => void;
}

/** The camera window; after a no, "Enable camera" opens Settings, as iOS does not ask twice. */
export function ScanWindow({
  size,
  cameraOn,
  access,
  locked,
  scanning,
  active,
  lockTravel = LOCK_TRAVEL,
  onEnable,
  onScanned,
}: ScanWindowProps) {
  const copy = useCopy();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const on = useSharedValue(cameraOn ? 1 : 0);
  const feedMounted = useFadingOut(cameraOn, FADE);

  useEffect(() => {
    on.set(withTiming(cameraOn ? 1 : 0, { duration: FADE, easing: Easing.out(Easing.ease) }));
  }, [cameraOn, on]);

  const feedStyle = useAnimatedStyle(() => ({ opacity: on.get() }));
  const offStyle = useAnimatedStyle(() => ({ opacity: 1 - on.get() }));
  const denied = access === 'denied';

  return (
    <View
      style={[
        styles.window,
        {
          width: size,
          height: size,
          borderRadius: theme.radii.window,
          backgroundColor: theme.colors.cameraWindow,
        },
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.colors.cameraBackdrop },
          feedStyle,
        ]}
        accessible={cameraOn}
        accessibilityRole="image"
        accessibilityLabel={copy.camera.picture}
      >
        {feedMounted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            active={active}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={scanning && cameraOn ? (result) => onScanned(result.data) : undefined}
          />
        ) : null}
        {CORNERS.map((corner) => (
          <Corner
            key={corner.d}
            d={corner.d}
            size={size}
            dx={corner.x}
            dy={corner.y}
            locked={locked}
            travel={lockTravel}
            reduceMotion={reduceMotion}
          />
        ))}
      </Animated.View>

      <Animated.View
        style={[StyleSheet.absoluteFill, offStyle]}
        pointerEvents={cameraOn ? 'none' : 'auto'}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.camera.enable}
          accessibilityHint={denied ? copy.camera.enableAfterNo : undefined}
          onPress={onEnable}
          style={[StyleSheet.absoluteFill, styles.off, { gap: theme.spacing.md }]}
        >
          <View style={{ opacity: 0.85 }}>
            <Icon name="camera" size={32} color={theme.colors.text} />
          </View>
          <ThemedText variant="buttonSmall">{copy.camera.enable}</ThemedText>
          <Svg
            width={size}
            height={size}
            viewBox={`0 0 ${ART} ${ART}`}
            fill="none"
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            {CORNERS.map((corner) => (
              <Path
                key={corner.d}
                d={corner.d}
                stroke={theme.colors.text}
                strokeWidth={4}
                strokeLinecap="round"
              />
            ))}
          </Svg>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** True while `shown`, and for `ms` after, so the picture fades out instead of cutting. */
function useFadingOut(shown: boolean, ms: number) {
  const [wasShown, setWasShown] = useState(shown);
  const [fading, setFading] = useState(false);
  if (wasShown !== shown) {
    setWasShown(shown);
    setFading(!shown);
  }
  useEffect(() => {
    if (!fading) return;
    const done = setTimeout(() => setFading(false), ms);
    return () => clearTimeout(done);
  }, [fading, ms]);
  return shown || fading;
}

interface CornerProps {
  d: string;
  size: number;
  dx: number;
  dy: number;
  locked: boolean;
  travel: number;
  reduceMotion: boolean;
}

function Corner({ d, size, dx, dy, locked, travel, reduceMotion }: CornerProps) {
  const theme = useTheme();
  const lock = useSharedValue(0);
  const distance = (travel * size) / ART;

  useEffect(() => {
    lock.set(
      withTiming(locked ? 1 : 0, {
        duration: reduceMotion ? 0 : 300,
        easing: bezier(theme.motion.easing.out),
      }),
    );
  }, [lock, locked, reduceMotion, theme.motion.easing.out]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: dx * distance * lock.get() },
      { translateY: dy * distance * lock.get() },
    ],
  }));

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.cornerShadow,
        { shadowColor: theme.colors.shadow },
        style,
      ]}
      pointerEvents="none"
    >
      <Svg width={size} height={size} viewBox={`0 0 ${ART} ${ART}`} fill="none">
        <Path d={d} stroke={theme.colors.text} strokeWidth={4} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  window: {
    overflow: 'hidden',
  },
  off: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerShadow: {
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
});
