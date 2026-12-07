// DEV TOOL: the app's one way into the dev tools, rendered once in the root layout. The dev panel
// is its own route (app/dev/panel.tsx), opened from the strip.

import { DevStrip } from './dev-strip';

/** The dev tools over every screen; nothing in production. */
export function DevTools() {
  if (!__DEV__) return null;
  return <DevStrip />;
}
