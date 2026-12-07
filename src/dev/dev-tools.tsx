import { DevStrip } from './dev-strip';

/** The only export the app may import from here (see eslint.config.js). */
export function DevTools() {
  if (!__DEV__) return null;
  return <DevStrip />;
}
