import { useEffect, useState } from 'react';
import { cancelAnimation, makeMutable, type SharedValue } from 'react-native-reanimated';

/**
 * A fixed list of shared values from one hook call. Hooks written inside an array literal break
 * under the React Compiler, which can skip them on a later render.
 */
export function useSharedValues<T>(initial: readonly T[]): SharedValue<T>[] {
  const [values] = useState(() => initial.map((value) => makeMutable(value)));
  useEffect(() => () => values.forEach((value) => cancelAnimation(value)), [values]);
  return values;
}
