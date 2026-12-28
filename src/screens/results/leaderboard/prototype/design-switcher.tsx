import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-provider';

import type { LeaderboardDesign } from '../leaderboard-layout';

// OPEN: Leaderboard design
const DESIGNS: readonly LeaderboardDesign[] = ['ends', 'beaten', 'split'];
const SHOWN = __DEV__ || process.env.EXPO_PUBLIC_DEMO === '1';

export function DesignSwitcher({
  design,
  onChange,
}: {
  design: LeaderboardDesign;
  onChange: (design: LeaderboardDesign) => void;
}) {
  const insets = useSafeAreaInsets();
  const { layout } = useTheme();
  if (!SHOWN) return null;
  const at = DESIGNS.indexOf(design);
  const count = `${at + 1}/${DESIGNS.length}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Prototype design ${count}`}
      onPress={() => onChange(DESIGNS[(at + 1) % DESIGNS.length])}
      style={[styles.button, { right: layout.screenInset, bottom: insets.bottom }]}
    >
      <Text style={styles.text}>{count}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: 'rgba(14, 14, 16, 0.8)',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
  },
});
