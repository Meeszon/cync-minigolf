import { useEffect, useState } from 'react';
import { cancelAnimation, makeMutable, type SharedValue } from 'react-native-reanimated';

// Not hooks in an array literal: the React Compiler can skip those on a later render.
export function useSharedValues<T>(initial: readonly T[]): SharedValue<T>[] {
  const [values] = useState(() => initial.map((value) => makeMutable(value)));
  useEffect(() => () => values.forEach((value) => cancelAnimation(value)), [values]);
  return values;
}
