import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import {
  designsCanSwitch,
  pickPlaceDesign,
  placeDesigns,
  usePlaceDesignIndex,
} from './place-designs';

const HEIGHT = 28;

export function DesignSwitch({ top }: { top: number }) {
  const theme = useTheme();
  const current = usePlaceDesignIndex();
  if (!designsCanSwitch) return null;
  return (
    <View pointerEvents="box-none" style={[styles.switch, { top: top - HEIGHT - 2 }]}>
      {placeDesigns.map((_, index) => (
        <Pressable
          key={index}
          accessibilityRole="button"
          accessibilityLabel={`Design ${index + 1}`}
          aria-selected={index === current}
          hitSlop={{ top: 4, bottom: 10 }}
          onPress={() => pickPlaceDesign(index)}
          style={[styles.choice, index === current && { backgroundColor: theme.colors.listBox }]}
        >
          <ThemedText variant="couponLine" allowFontScaling={false}>
            {index + 1}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  switch: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  choice: {
    width: 48,
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
