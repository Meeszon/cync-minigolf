import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { Sheet, SheetTitle } from '@/components/sheet/sheet';
import { sheetLayout } from '@/components/sheet/sheet-layout';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

export const INSTRUCTION_COPY = {
  title: 'Place your ball',
  line: 'Place your golf ball in the white circle to start the round. Then just play.',
  button: 'Got it',
  video: 'A hand places a golf ball inside the white circle on the tee',
} as const;

interface InstructionSheetProps {
  open: boolean;
  onClose: () => void;
}

export function InstructionSheet({ open, onClose }: InstructionSheetProps) {
  const theme = useTheme();
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={INSTRUCTION_COPY.title}>
      <SheetTitle>{INSTRUCTION_COPY.title}</SheetTitle>
      <VideoStandIn />
      <ThemedText
        variant="body"
        color={theme.colors.textSecondary}
        style={[styles.centre, { marginTop: theme.spacing.lg }]}
      >
        {INSTRUCTION_COPY.line}
      </ThemedText>
      <PrimaryButton
        label={INSTRUCTION_COPY.button}
        onPress={onClose}
        style={{ marginTop: theme.spacing.xl }}
      />
    </Sheet>
  );
}

// OPEN: Instruction video. A labelled stand-in until the clip is in the repo (Expo Go has no
// video player without expo-video).
function VideoStandIn() {
  const theme = useTheme();
  const { round } = theme;
  const ring = 96;
  const scale = ring / round.ball;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={INSTRUCTION_COPY.video}
      style={[
        styles.video,
        {
          height: sheetLayout.videoHeight,
          borderRadius: sheetLayout.videoRadius,
          backgroundColor: theme.colors.mediaBackdrop,
          marginTop: theme.spacing.xl,
          gap: theme.spacing.sm,
        },
      ]}
    >
      <Svg width={ring} height={ring} viewBox={`0 0 ${round.ball} ${round.ball}`} fill="none">
        <Circle
          cx={round.ball / 2}
          cy={round.ball / 2}
          r={round.teeRadius}
          stroke={theme.colors.text}
          strokeOpacity={theme.roundFade.tee}
          strokeWidth={round.teeStroke / scale}
          strokeLinecap="round"
          strokeDasharray={round.teeDash.map((d) => d / scale)}
        />
      </Svg>
      <ThemedText variant="caps" color={theme.colors.textTertiary}>
        Video stand-in
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    textAlign: 'center',
  },
  video: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
