import { DevStrip } from './dev-strip';

export function DevTools() {
  if (!__DEV__) return null;
  return <DevStrip />;
}
