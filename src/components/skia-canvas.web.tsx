// eslint-disable-next-line no-restricted-syntax
import { Canvas as SkiaCanvas } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

// The web stack keeps the screens under the top one mounted, and Chrome drops the oldest WebGL context past 16.
export function Canvas(props: ComponentProps<typeof SkiaCanvas>) {
  const focused = useIsFocused();
  return focused ? <SkiaCanvas {...props} /> : <View style={props.style} pointerEvents="none" />;
}
