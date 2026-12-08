import { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

/** Fades in while coming up from `rise` points below. */
export function useRise(p: SharedValue<number>, rise: number) {
  return useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: (1 - p.get()) * rise }],
  }));
}
