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

import { useTheme } from '@/theme/theme-provider';

import { FlatBall, type BallArt } from '../ball';
import { useFieldFocus } from '../fields/use-field-focus';
import { Icon } from '../icon';
import { bezier } from '../motion';
import { ThemedText } from '../themed-text';

type AnimatedViewStyle = StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>;

interface PlayerRowProps {
  /** From useBallArt(), shared by every ball on the screen. */
  art: BallArt | null;
  /** The ball's print colour (BallColor.print). */
  color: string;
  /**
   * - joined: the player's name and a tag ("You", "Joined"); nothing to type.
   * - field: a name field in the row (an open seat on Your group; later, a name you may change
   *   during the round). The field shows `value`, or `placeholder` (the ball's colour) when empty.
   */
  kind: 'joined' | 'field';
  /** joined: the name shown. */
  name?: string;
  /** The tag at the end of the row ("You", "Joined"); a field shows it after the pen. */
  tag?: string;
  /**
   * The row's fill when it is not being typed in: the light fill of a player in the round, or the
   * dark fill of a field. Defaults to light for joined, dark for a field (during the round a field
   * with a name in it looks like a joined row). Either way a field being typed in has the dark
   * focused fill and ring, and nothing of the light fill shows through it.
   */
  filled?: boolean;
  /** The ball of a seat nobody has named yet: at 45%. */
  ballDimmed?: boolean;
  /** The flat ball is hidden (the 3D ball is drawn over its spot). */
  ballHidden?: boolean;

  // A field row.
  value?: string;
  placeholder?: string;
  onChangeText?: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  returnKeyType?: ReturnKeyTypeOptions;
  /** Return goes to the next field instead of putting the keyboard away. */
  submitBehavior?: 'submit' | 'blurAndSubmit';
  maxLength?: number;
  editable?: boolean;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  /** VoiceOver: the field's label (the row's label for a joined row is made from its name and tag). */
  accessibilityLabel?: string;
  accessibilityHint?: string;

  /** A screen's choreography may move the row's card, name and tag on their own. */
  cardStyle?: AnimatedViewStyle;
  nameStyle?: AnimatedViewStyle;
  tagStyle?: AnimatedViewStyle;
  testID?: string;
}

/**
 * A player row (Your group, and later Your group during the round): a 64 px card, radius 20, with
 * the ball's flat seat ball (40 px) on the left, then the player's name (600, 18/22) and a tag, or
 * a name field. A field darkens and takes a thin white inset ring while it is typed in (switched on
 * the UI thread, as TextField). When a field row turns into a joined row (a friend drops in on
 * their own phone) the name and tag fade in from 4 px below and the ball comes up to full.
 */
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
            {/* One animated style per view: the screen's (outside) and the arrival (inside) both
                set opacity, and on one view the one written last would win. */}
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

/**
 * A row's seat ball prints its mark `mark` across on a `ball` ball (21 on 40), against a Pick
 * your ball seat's 46%.
 */
export function rowSeatMark(ball: number, mark: number): number {
  return mark / ball / SEAT_MARK;
}

/**
 * The walkthrough's seat logo on Pick your ball: 46% of the ball. A venue's `seatMark.size` is
 * this times its own factor (PAR 1.2, Tap Ins 0.9), which a row keeps.
 */
const SEAT_MARK = 0.46;

/**
 * Name and tag fade in from 4 px below when the row turns joined after it first showed (450 ms);
 * a row that is joined from the start just shows.
 */
function useArrival(joined: boolean, reduceMotion: boolean) {
  const theme = useTheme();
  const { arrival } = theme.motion;
  const shown = useSharedValue(1);
  const was = useRef(joined);

  useEffect(() => {
    if (joined && !was.current) {
      shown.set(0);
      shown.set(withTiming(1, { duration: arrival.duration, easing: bezier(arrival.easing) }));
    }
    was.current = joined;
  }, [arrival, joined, shown]);

  const from = reduceMotion ? 0 : arrival.from;
  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * from }],
  }));
}

/** The ball of a seat nobody has named is at 45%; it comes up to full in 300 ms. */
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
