import type { ReactNode } from 'react';

/** Native already measures the safe area (expo-router's provider). */
export function SafeArea({ children }: { children: ReactNode }) {
  return children;
}
