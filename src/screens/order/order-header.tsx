import { StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { GlideView, SideGlideView, type Place } from '@/components/motion';
import { HeaderSwap } from '@/components/screen/header-swap';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

interface OrderHeaderProps {
  reviewing: boolean;
  whereLabel: string;
  onHelp: () => void;
  onBack: () => void;
  onWhere: () => void;
}

export function OrderHeader({ reviewing, whereLabel, onHelp, onBack, onWhere }: OrderHeaderProps) {
  const copy = useCopy();
  const theme = useTheme();
  const size = theme.layout.iconButtonSize;
  const top = useHeaderBottom() - size;
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.header,
        {
          top,
          left: theme.layout.screenInset,
          right: theme.layout.screenInset,
          height: size,
        },
      ]}
    >
      <HeaderSwap
        swapped={reviewing}
        before={<RoundIconButton icon="mapPin" label={whereLabel} onPress={onWhere} />}
        after={<RoundIconButton icon="back" label={copy.order.header.back} onPress={onBack} />}
      />
      <GlideView k={theme.motion.glide.title} pointerEvents="none" style={styles.titles}>
        <Title place={reviewing ? -1 : 0}>{copy.order.header.menu}</Title>
        <Title place={reviewing ? 0 : 1}>{copy.order.header.yourOrder}</Title>
      </GlideView>
      <RoundIconButton icon="question" label={copy.common.help} onPress={onHelp} />
    </View>
  );
}

function Title({ place, children }: { place: Place; children: string }) {
  const { motion } = useTheme();
  return (
    <SideGlideView place={place} k={motion.glide.title} style={styles.title}>
      <ThemedText variant="header" numberOfLines={1} accessibilityRole="header">
        {children}
      </ThemedText>
    </SideGlideView>
  );
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  titles: {
    flex: 1,
    alignSelf: 'stretch',
  },
  title: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
