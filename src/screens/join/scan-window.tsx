import { CameraView } from 'expo-camera';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Icon } from '@/components/icon';
import { bezier } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

/** The artboard's window: 318 px, the corner marks drawn in its units. */
const ART = 318;
const CORNERS = [
  { d: 'M22 68 V42 A20 20 0 0 1 42 22 H68', x: 1, y: 1 },
  { d: 'M250 22 H276 A20 20 0 0 1 296 42 V68', x: -1, y: 1 },
  { d: 'M296 250 V276 A20 20 0 0 1 276 296 H250', x: -1, y: -1 },
  { d: 'M68 296 H42 A20 20 0 0 1 22 276 V250', x: 1, y: -1 },
] as const;
/** How far the corners close in on a QR, in artboard px. */
const LOCK = 71;

export type CameraAccess = 'unknown' | 'ask' | 'granted' | 'denied';

interface ScanWindowProps {
  size: number;
  cameraOn: boolean;
  access: CameraAccess;
  /** The corners have closed on a QR. */
  locked: boolean;
  /** Scans are taken (not while a code is checked, or while typing). */
  scanning: boolean;
  /** The camera picture runs (off while the window is put away). */
  active: boolean;
  onEnable: () => void;
  onScanned: (data: string) => void;
}

/**
 * The camera window of Join a round. Off: a dark window with "Enable camera". On: the camera
 * picture with the corner marks, which close in when a QR is found.
 */
export function ScanWindow({
  size,
  cameraOn,
  access,
  locked,
  scanning,
  active,
  onEnable,
  onScanned,
}: ScanWindowProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const on = useSharedValue(cameraOn ? 1 : 0);

  useEffect(() => {
    on.set(withTiming(cameraOn ? 1 : 0, { duration: 300, easing: Easing.out(Easing.ease) }));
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
        accessibilityLabel="Camera picture, looking for a QR code"
      >
        {cameraOn ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            active={active}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={scanning ? (result) => onScanned(result.data) : undefined}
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
          accessibilityLabel={denied ? 'Camera is off. Open Settings to allow it' : 'Enable camera'}
          onPress={onEnable}
          style={[StyleSheet.absoluteFill, styles.off, { gap: theme.spacing.md }]}
        >
          <View style={{ opacity: 0.85 }}>
            <Icon name="camera" size={32} color={theme.colors.text} />
          </View>
          {denied ? (
            // OPEN: Camera permission. Denied is not designed: the window stays and says where to fix it.
            <View style={[styles.deniedText, { gap: theme.spacing.xxs }]}>
              <ThemedText variant="buttonSmall" style={styles.centre}>
                Camera is off
              </ThemedText>
              <ThemedText
                variant="bodySmall"
                color={theme.colors.textSecondary}
                style={styles.centre}
              >
                Allow it in Settings, or tap the boxes to type the code.
              </ThemedText>
            </View>
          ) : (
            <ThemedText variant="buttonSmall">Enable camera</ThemedText>
          )}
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

interface CornerProps {
  d: string;
  size: number;
  dx: number;
  dy: number;
  locked: boolean;
  reduceMotion: boolean;
}

/** One corner mark over the camera picture; it closes in on a QR (.3 s, ease-out). */
function Corner({ d, size, dx, dy, locked, reduceMotion }: CornerProps) {
  const theme = useTheme();
  const lock = useSharedValue(0);
  const distance = (LOCK * size) / ART;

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
  deniedText: {
    maxWidth: 220,
    alignItems: 'center',
  },
  centre: {
    textAlign: 'center',
  },
  // The corners' drop shadow on the camera picture (0 1px 3px, 30% black).
  cornerShadow: {
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
});
