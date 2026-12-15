import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { Sheet, SheetTitle } from '@/components/sheet/sheet';
import { sheetLayout } from '@/components/sheet/sheet-layout';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

interface InstructionSheetProps {
  open: boolean;
  onClose: () => void;
}

export function InstructionSheet({ open, onClose }: InstructionSheetProps) {
  const copy = useCopy();
  const theme = useTheme();
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={copy.round.instruction.title}>
      <SheetTitle>{copy.round.instruction.title}</SheetTitle>
      <VideoStandIn />
      <ThemedText
        variant="body"
        color={theme.colors.textSecondary}
        style={[styles.centre, { marginTop: theme.spacing.lg }]}
      >
        {copy.round.instruction.line}
      </ThemedText>
      <PrimaryButton
        label={copy.common.gotIt}
        onPress={onClose}
        style={{ marginTop: theme.spacing.xl }}
      />
    </Sheet>
  );
}

// OPEN: Instruction video. A labelled stand-in until the clip is in the repo (Expo Go has no
// video player without expo-video).
function VideoStandIn() {
  const copy = useCopy();
  const theme = useTheme();
  const { round } = theme;
  const ring = 96;
  const scale = ring / round.ball;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={copy.round.instruction.video}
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
        {copy.round.instruction.standIn}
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
