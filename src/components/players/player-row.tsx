import { useEffect, useRef, type ComponentRef, type Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type ReturnKeyTypeOptions,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type AnimatedStyle,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '@/theme/theme-provider';
import { maxFontScale } from '@/theme/typography';

import { FlatBall, type BallArt } from '../ball';
import { useFieldFocus } from '../fields/use-field-focus';
import { Icon } from '../icon';
import { bezier, haptics } from '../motion';
import { ThemedText } from '../themed-text';

type AnimatedViewStyle = StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>;

interface PlayerRowProps {
  art: BallArt | null;
  color: string;
  kind: 'joined' | 'field';
  name?: string;
  tag?: string;
  filled?: boolean;
  ballDimmed?: boolean;
  ballHidden?: boolean;

  value?: string;
  placeholder?: string;
  onChange?: TextInputProps['onChange'];
  onChangeText?: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  returnKeyType?: ReturnKeyTypeOptions;
  submitBehavior?: 'submit' | 'blurAndSubmit';
  editable?: boolean;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  accessibilityLabel?: string;
  accessibilityHint?: string;

  cardStyle?: AnimatedViewStyle;
  nameStyle?: AnimatedViewStyle;
  tagStyle?: AnimatedViewStyle;
  testID?: string;
}

export function PlayerRow({
  art,
  color,
  kind,
  name = '',
  tag,
  filled,
  ballDimmed = false,
  ballHidden = false,
  value = '',
  placeholder,
  onChange,
  onChangeText,
  onFocus,
  onBlur,
  onSubmitEditing,
  returnKeyType = 'done',
  submitBehavior,
  editable = true,
  inputRef,
  accessibilityLabel,
  accessibilityHint,
  cardStyle,
  nameStyle,
  tagStyle,
  testID,
}: PlayerRowProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { layout, colors } = theme;
  const joined = kind === 'joined';
  const { focused, layer } = useFieldFocus();
  const pen = useAnimatedStyle(() => ({ opacity: 1 - focused.get() }));
  const arrival = useArrival(joined, reduceMotion);
  const ballStyle = useBallDim(ballDimmed);
  const light = filled ?? joined;
  const lightFill = useAnimatedStyle(() => ({ opacity: joined ? 1 : 1 - focused.get() }));

  return (
    <Animated.View
      testID={testID}
      style={[styles.row, { height: layout.rowHeight }]}
      accessible={joined}
      accessibilityLabel={joined ? [name, tag].filter(Boolean).join(', ') : undefined}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: theme.radii.lg, backgroundColor: light ? undefined : colors.field },
          cardStyle,
        ]}
      >
        {light ? (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: theme.radii.lg, backgroundColor: colors.rowJoined },
              lightFill,
            ]}
          />
        ) : null}
        {joined ? null : (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: theme.radii.lg,
                backgroundColor: colors.fieldFocused,
                boxShadow: `inset 0 0 0 1.5px ${colors.fieldRingFocused}`,
              },
              layer,
            ]}
          />
        )}
      </Animated.View>
      <View
        style={[
          styles.content,
          {
            paddingLeft: layout.rowPadLeft,
            paddingRight: layout.rowPadRight,
            gap: layout.rowInnerGap,
          },
        ]}
      >
        <Animated.View style={ballStyle}>
          <FlatBall
            art={art}
            color={color}
            size={layout.rowBall}
            seatMark={rowSeatMark(layout.rowBall, layout.rowBallMark)}
            hidden={ballHidden}
          />
        </Animated.View>
        {joined ? (
          <>
            <Animated.View style={[styles.grow, nameStyle]}>
              <Animated.View style={arrival}>
                <ThemedText variant="rowName" numberOfLines={1} style={styles.name}>
                  {name}
                </ThemedText>
              </Animated.View>
            </Animated.View>
            {tag ? (
              <Animated.View style={tagStyle}>
                <Animated.View style={arrival}>
                  <ThemedText variant="rowTag" color={colors.textSecondary}>
                    {tag}
                  </ThemedText>
                </Animated.View>
              </Animated.View>
            ) : null}
          </>
        ) : (
          <>
            <TextInput
              ref={inputRef}
              value={value}
              onChange={onChange}
              onChangeText={onChangeText}
              onFocus={() => {
                focused.set(1);
                onFocus?.();
              }}
              onBlur={() => {
                focused.set(0);
                onBlur?.();
              }}
              onSubmitEditing={onSubmitEditing}
              submitBehavior={submitBehavior}
              returnKeyType={returnKeyType}
              placeholder={placeholder}
              placeholderTextColor={colors.textTertiary}
              selectionColor={colors.text}
              editable={editable}
              maxFontSizeMultiplier={maxFontScale}
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="off"
              spellCheck={false}
              accessibilityLabel={accessibilityLabel}
              accessibilityHint={accessibilityHint}
              testID={testID ? `${testID}-field` : undefined}
              style={[theme.text.rowName, styles.input, { color: colors.text }]}
            />
            {value === '' ? (
              <Animated.View pointerEvents="none" style={pen}>
                <Icon name="pen" size={18} color={colors.textTertiary} />
              </Animated.View>
            ) : null}
            {tag ? (
              <ThemedText
                variant="rowTag"
                color={colors.textSecondary}
                accessibilityElementsHidden
                importantForAccessibility="no"
              >
                {tag}
              </ThemedText>
            ) : null}
          </>
        )}
      </View>
    </Animated.View>
  );
}

export function rowSeatMark(ball: number, mark: number): number {
  return mark / ball / SEAT_MARK;
}

const SEAT_MARK = 0.46;

function useArrival(joined: boolean, reduceMotion: boolean) {
  const theme = useTheme();
  const { arrival } = theme.motion;
  const shown = useSharedValue(1);
  const was = useRef(joined);

  useEffect(() => {
    if (joined && !was.current) {
      shown.set(0);
      shown.set(
        withTiming(1, { duration: arrival.duration, easing: bezier(arrival.easing) }, (done) => {
          if (done) scheduleOnRN(haptics.soft);
        }),
      );
    }
    was.current = joined;
  }, [arrival, joined, shown]);

  const from = reduceMotion ? 0 : arrival.from;
  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * from }],
  }));
}

function useBallDim(dimmed: boolean) {
  const theme = useTheme();
  const target = dimmed ? theme.fade.openSeat : 1;
  const opacity = useSharedValue(target);
  useEffect(() => {
    opacity.set(withTiming(target, { duration: theme.motion.arrival.ball, easing: Easing.ease }));
  }, [opacity, target, theme.motion.arrival.ball]);
  return useAnimatedStyle(() => ({ opacity: opacity.get() }));
}

const styles = StyleSheet.create({
  row: {
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    textAlign: 'left',
  },
  input: {
    textAlign: 'left',
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: 0,
    // The line height would push the text off centre in a single-line input.
    lineHeight: undefined,
  },
});
