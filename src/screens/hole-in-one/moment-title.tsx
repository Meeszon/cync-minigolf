import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { holeInOneLayout } from './hole-in-one-layout';
import { HIO_COPY } from './hole-in-one-view';
import { letterAt, lineAt, type MomentKind, type MomentLayout } from './moment-plan';
import { sinceBack, type ClockProps } from './use-moment-clock';

const LETTERS = Array.from(HIO_COPY.title);

interface MomentTitleProps extends ClockProps {
  kind: MomentKind;
  layout: MomentLayout;
  top: number;
  color: string;
  aceLine: string | null;
}

/**
 * "Hole in one!", one letter at a time (each its own view, so each can bounce): white over the
 * coupon, the venue's text colour for a later one, with "Alex aced hole 7" under.
 */
export const MomentTitle = memo(function MomentTitle({
  clock,
  backAt,
  reduced,
  kind,
  layout,
  top,
  color,
  aceLine,
}: MomentTitleProps) {
  const theme = useTheme();
  const line = useAnimatedStyle(() => {
    const c = clock.get();
    const l = lineAt(kind, reduced, Math.max(0, c), sinceBack(c, backAt.get()));
    return { opacity: l.opacity, transform: [{ translateY: l.y }] };
  });
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityRole="header"
      accessibilityLabel={aceLine ? `${HIO_COPY.title} ${aceLine}` : HIO_COPY.title}
      style={[styles.title, { top }]}
    >
      <View style={styles.letters}>
        {LETTERS.map((ch, i) => (
          <TitleLetter
            key={i}
            index={i}
            ch={ch}
            clock={clock}
            backAt={backAt}
            reduced={reduced}
            kind={kind}
            layout={layout}
            color={color}
          />
        ))}
      </View>
      {aceLine ? (
        <Animated.View style={[{ marginTop: holeInOneLayout.lineGap }, line]}>
          <ThemedText variant="aceLine" color={theme.colors.textSecondary} numberOfLines={1}>
            {aceLine}
          </ThemedText>
        </Animated.View>
      ) : null}
    </View>
  );
});

interface TitleLetterProps extends ClockProps {
  index: number;
  ch: string;
  kind: MomentKind;
  layout: MomentLayout;
  color: string;
}

const TitleLetter = memo(function TitleLetter({
  index,
  ch,
  clock,
  backAt,
  reduced,
  kind,
  layout,
  color,
}: TitleLetterProps) {
  const anim = useAnimatedStyle(() => {
    const c = clock.get();
    const l = letterAt(kind, reduced, index, Math.max(0, c), sinceBack(c, backAt.get()), layout);
    return {
      opacity: l.opacity,
      transform: [{ translateY: l.y }, { scale: l.scale }, { rotate: `${l.rotate}deg` }],
    };
  });
  return (
    <Animated.View style={anim}>
      <ThemedText variant="momentTitle" color={color}>
        {ch}
      </ThemedText>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  title: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  letters: {
    flexDirection: 'row',
  },
});
