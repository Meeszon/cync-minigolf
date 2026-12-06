import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { FadeSwapView } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

export const FIX_COPY = {
  title: 'Fix a score',
  body: 'The ball counts every stroke. If it got one wrong, change it with − and +.',
  undo: (hole: number) => `Undo changes on hole ${hole}`,
  cancel: 'Cancel, put the scores back',
  done: 'Done, keep these scores',
  previous: 'Previous hole',
  next: 'Next hole',
  failed: 'A fixed score did not save. Try again.',
} as const;

interface FixIntroProps {
  shown: boolean;
  /** Read when `shown` changes: no motion (the hole view is out of sight). */
  instant: boolean;
  /** The band it is centred in (round-layout: the block's top to 24 above the list). */
  top: number;
  bottom: number;
  hole: number;
  /** Something on this hole was changed here: the Undo link instead of the hint. */
  canUndo: boolean;
  hint: string;
  onUndo: () => void;
}

/**
 * Where the dial was while Fix a score is open (the walkthrough's intro): "Fix a score", what to
 * do, and under it the hint to use ‹ › or, once something on the hole is changed, "Undo changes
 * on hole N". Comes in from 8 below (280 ms from 60) as the dial fades; goes down 8 (200 ms).
 */
export const FixIntro = memo(function FixIntro({
  shown,
  instant,
  top,
  bottom,
  hole,
  canUndo,
  hint,
  onUndo,
}: FixIntroProps) {
  const theme = useTheme();
  const fix = theme.fix;
  return (
    <FadeSwapView
      shown={shown}
      late
      lift={theme.motion.fix.lift}
      instant={instant}
      pointerEvents="box-none"
      style={[
        styles.band,
        { top, height: Math.max(0, bottom - top), left: fix.introInset, right: fix.introInset },
      ]}
    >
      <ThemedText variant="heading" accessibilityRole="header" style={styles.centre}>
        {FIX_COPY.title}
      </ThemedText>
      <ThemedText
        variant="body"
        color={theme.colors.textSecondary}
        style={[styles.centre, { marginTop: fix.introLineGap, maxWidth: fix.introTextMax }]}
      >
        {FIX_COPY.body}
      </ThemedText>
      <View
        style={[styles.action, { marginTop: fix.introActionGap, height: fix.introActionHeight }]}
      >
        {canUndo ? (
          <PressableScale
            accessibilityRole="button"
            onPress={onUndo}
            style={[
              styles.action,
              { height: fix.introActionHeight, paddingHorizontal: fix.introActionPadX },
            ]}
          >
            <ThemedText variant="link" style={styles.underline}>
              {FIX_COPY.undo(hole)}
            </ThemedText>
          </PressableScale>
        ) : (
          <ThemedText variant="bodySmall" color={theme.colors.textTertiary}>
            {hint}
          </ThemedText>
        )}
      </View>
    </FadeSwapView>
  );
});

const styles = StyleSheet.create({
  band: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centre: {
    textAlign: 'center',
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  underline: {
    textDecorationLine: 'underline',
  },
});
