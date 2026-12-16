import { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

export function useRise(p: SharedValue<number>, rise: number) {
  return useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: (1 - p.get()) * rise }],
  }));
}
