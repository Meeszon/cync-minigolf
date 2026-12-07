import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

/**
 * Focus as a UI-thread layer, so focusing re-renders nothing and moves no layout. Set `focused`
 * from onFocus/onBlur; `shown` false keeps the layer off (an error ring shows instead).
 */
export function useFieldFocus(shown = true) {
  const focused = useSharedValue(0);
  const layer = useAnimatedStyle(() => ({ opacity: shown ? focused.get() : 0 }));
  return { focused, layer };
}
