import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

/**
 * A field's focus, kept on the UI thread: `focused` is 1 while the field has the keyboard, and
 * `layer` is the style of the layer that shows it (the darker fill and the thin inset ring), so
 * focusing a field re-renders nothing and changes no layout. Set `focused` from the input's
 * onFocus and onBlur. `shown` false keeps the layer off (an error ring shows instead).
 */
export function useFieldFocus(shown = true) {
  const focused = useSharedValue(0);
  const layer = useAnimatedStyle(() => ({ opacity: shown ? focused.get() : 0 }));
  return { focused, layer };
}
