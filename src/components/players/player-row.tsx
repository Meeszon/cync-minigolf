import { useEffect, useRef, type ComponentRef, type Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type ReturnKeyTypeOptions,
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

import { FlatBall, type BallArt } from '../ball';
import { useFieldFocus } from '../fields/use-field-focus';
import { Icon } from '../icon';
import { bezier, haptics } from '../motion';
import { ThemedText } from '../themed-text';

type AnimatedViewStyle = StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>;

interface PlayerRowProps {
  /** From useBallArt(), shared by every ball on the screen. */
  art: BallArt | null;
  /** BallColor.print. */
  color: string;
  /** joined: a name and tag; field: a name field showing `value`, or `placeholder` when empty. */
  kind: 'joined' | 'field';
  name?: string;
  /** "You", "Joined"; a field shows it after the pen. */
  tag?: string;
  /** Light fill while not typed in; defaults to light for joined, dark for a field. */
  filled?: boolean;
  /** For a seat nobody has named yet. */
  ballDimmed?: boolean;
  /** The 3D ball is drawn over its spot. */
  ballHidden?: boolean;

  // A field row.
  value?: string;
  placeholder?: string;
  onChangeText?: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  returnKeyType?: ReturnKeyTypeOptions;
  submitBehavior?: 'submit' | 'blurAndSubmit';
  maxLength?: number;
  editable?: boolean;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  /** The field's label; a joined row builds its own from name and tag. */
  accessibilityLabel?: string;
  accessibilityHint?: string;

  /** A screen's choreography may move the card, name and tag on their own. */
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
  onChangeText,
  onFocus,
  onBlur,
  onSubmitEditing,
  returnKeyType = 'done',
  submitBehavior,
  maxLength,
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
  const pen = useAnimatedStyle(() => ({ opacity: value === '' ? 1 - focused.get() : 0 }));
  const arrival = useArrival(joined, reduceMotion);
  const ballStyle = useBallDim(ballDimmed);
  const light = filled ?? joined;
  // A light field hides its light fill while it is typed in, so it focuses exactly as a dark one.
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
          <>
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
          </>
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
            {/* Nested views: the screen's style and the arrival both set opacity. */}
            <Animated.View style={[styles.grow, nameStyle]}>
              <Animated.View style={arrival}>
                <ThemedText variant="rowName" numberOfLines={1}>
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
              maxLength={maxLength}
              editable={editable}
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="off"
              spellCheck={false}
              accessibilityLabel={accessibilityLabel}
              accessibilityHint={accessibilityHint}
              testID={testID ? `${testID}-field` : undefined}
              style={[theme.text.rowName, styles.input, { color: colors.text }]}
            />
            <Animated.View pointerEvents="none" style={pen}>
              <Icon name="pen" size={18} color={colors.textTertiary} />
            </Animated.View>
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

/** The seat-mark factor that prints the mark `mark` across on a `ball` ball. */
export function rowSeatMark(ball: number, mark: number): number {
  return mark / ball / SEAT_MARK;
}

// Pick your ball's seat mark as a share of the ball; a venue's seatMark.size scales it.
const SEAT_MARK = 0.46;

// Only a row that turns joined after it first showed fades in, with a soft haptic as it lands; one
// joined from the start shows.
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
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: 0,
    // The line height would push the text off centre in a single-line input.
    lineHeight: undefined,
  },
});
