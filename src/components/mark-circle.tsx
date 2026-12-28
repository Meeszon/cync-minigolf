import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

interface MarkCircleProps {
  size?: number;
  dashed?: boolean;
  children: ReactNode;
}

export function MarkCircle({ size = 40, dashed = false, children }: MarkCircleProps) {
  const theme = useTheme();
  const fill = dashed ? styles.dashed : { backgroundColor: theme.colors.primaryFill };
  const round = { width: size, height: size, borderRadius: size / 2 };
  return <View style={[styles.circle, round, fill]}>{children}</View>;
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashed: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.6)',
  },
});
