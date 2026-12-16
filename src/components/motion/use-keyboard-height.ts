import { useKeyboardHandler } from 'react-native-keyboard-controller';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

export function useKeyboardHeight(): SharedValue<number> {
  const height = useSharedValue(0);
  const follow = (event: { height: number }) => {
    'worklet';
    height.set(event.height);
  };
  // Not onStart: on iOS it already carries the height the keyboard will end at.
  useKeyboardHandler({ onMove: follow, onInteractive: follow, onEnd: follow }, []);
  return height;
}
