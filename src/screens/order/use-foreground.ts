import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** False while the app is in the background. */
export function useForeground(): boolean {
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'inactive') setForeground(next === 'active');
    });
    return () => sub.remove();
  }, []);
  return foreground;
}
