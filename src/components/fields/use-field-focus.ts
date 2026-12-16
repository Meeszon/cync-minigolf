import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

export function useFieldFocus(shown = true) {
  const focused = useSharedValue(0);
  const layer = useAnimatedStyle(() => ({ opacity: shown ? focused.get() : 0 }));
  return { focused, layer };
}
