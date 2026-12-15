import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

// The skill's PICKER.md chrome, verbatim values; not themed on purpose.
const EASE = Easing.bezier(0.23, 1, 0.32, 1);

interface ProtoPickerProps {
  names: readonly string[];
  active: number;
  onPick: (i: number) => void;
  onReplay?: () => void;
  position: 'top' | 'bottom';
  /** From the screen's edge, the safe area included. */
  offset: number;
}

export function ProtoPicker({
  names,
  active,
  onPick,
  onReplay,
  position,
  offset,
}: ProtoPickerProps) {
  const reduceMotion = useReducedMotion();
  const [frames, setFrames] = useState<{ x: number; width: number }[]>([]);
  const ready = useRef(false);
  const x = useSharedValue(0);
  const width = useSharedValue(0);

  const frame = frames[active];
  useEffect(() => {
    if (!frame) return;
    const animate = ready.current && !reduceMotion;
    x.set(animate ? withTiming(frame.x, { duration: 250, easing: EASE }) : frame.x);
    width.set(animate ? withTiming(frame.width, { duration: 250, easing: EASE }) : frame.width);
    if (!ready.current)
      requestAnimationFrame(() => requestAnimationFrame(() => (ready.current = true)));
  }, [frame, reduceMotion, width, x]);

  const highlight = useAnimatedStyle(() => ({
    width: width.get(),
    transform: [{ translateX: x.get() }],
  }));

  const onItemLayout = (i: number) => (event: LayoutChangeEvent) => {
    const { x: left, width: w } = event.nativeEvent.layout;
    setFrames((prev) => {
      const next = [...prev];
      next[i] = { x: left, width: w };
      return next;
    });
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, position === 'top' ? { top: offset } : { bottom: offset }]}
    >
      <View role="navigation" aria-label="Prototype variants" style={[styles.picker, glass]}>
        <Animated.View aria-hidden pointerEvents="none" style={[styles.highlight, highlight]} />
        {names.map((name, i) => (
          <Item
            key={name}
            label={name}
            active={i === active}
            onPress={() => onPick(i)}
            onLayout={onItemLayout(i)}
          />
        ))}
        {onReplay ? (
          <>
            <View aria-hidden style={styles.divider} />
            <Item label="↻" accessibilityLabel="Replay animation (R)" replay onPress={onReplay} />
          </>
        ) : null}
      </View>
    </View>
  );
}

function Item({
  label,
  accessibilityLabel,
  active = false,
  replay = false,
  onPress,
  onLayout,
}: {
  label: string;
  accessibilityLabel?: string;
  active?: boolean;
  replay?: boolean;
  onPress: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : 1 - 0.03 * pressed.get() }],
  }));
  const press = (to: number) => pressed.set(withTiming(to, { duration: 160, easing: EASE }));
  return (
    <Animated.View style={style} onLayout={onLayout}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={replay ? undefined : { selected: active }}
        aria-current={active ? true : undefined}
        onPress={onPress}
        onPressIn={() => press(1)}
        onPressOut={() => press(0)}
        style={({ hovered, focused }: { hovered?: boolean; focused?: boolean }) => [
          styles.item,
          replay && styles.replay,
          focused && Platform.OS === 'web' ? focusRing : null,
        ]}
      >
        {({ hovered }: { hovered?: boolean }) => (
          <Text
            style={[
              styles.text,
              replay && styles.replayText,
              {
                color: active
                  ? '#fff'
                  : hovered
                    ? 'rgba(255,255,255,0.85)'
                    : 'rgba(255,255,255,0.55)',
              },
            ]}
          >
            {label}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const glass = {
  backgroundColor: 'rgba(10,10,10,0.82)',
  boxShadow:
    'inset 0 0 0 1px rgba(255,255,255,0.08), 0 8px 24px rgba(0,0,0,0.24), 0 2px 6px rgba(0,0,0,0.12)',
  ...(Platform.OS === 'web' ? { backdropFilter: 'blur(12px) saturate(1.4)' } : null),
} as ViewStyle;

const focusRing = {
  outlineWidth: 2,
  outlineStyle: 'solid',
  outlineColor: 'rgba(255,255,255,0.4)',
  outlineOffset: 2,
} as ViewStyle;

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2147483647,
  },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    padding: 4,
    borderRadius: 999,
  },
  highlight: {
    position: 'absolute',
    top: 4,
    left: 0,
    height: 28,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  item: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 999,
    justifyContent: 'center',
  },
  replay: {
    paddingHorizontal: 10,
  },
  text: {
    fontFamily: Platform.select({
      web: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      default: undefined,
    }),
    fontSize: 13,
    lineHeight: 13,
    userSelect: 'none',
  },
  replayText: {
    fontSize: 14,
    lineHeight: 14,
  },
  divider: {
    width: 1,
    height: 16,
    marginHorizontal: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
});
