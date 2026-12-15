import type { Backend } from './backend';

export type * from './backend';

// A literal env check around each require, so a build that picks another backend drops the fake
// (and its simulator) from the bundle. Unset or "fake": the fake.
function chosenBackend(): Backend {
  if (process.env.EXPO_PUBLIC_BACKEND === undefined || process.env.EXPO_PUBLIC_BACKEND === 'fake') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('./fake-backend') as typeof import('./fake-backend')).fakeBackend;
  }
  throw new Error(`EXPO_PUBLIC_BACKEND "${process.env.EXPO_PUBLIC_BACKEND}" is not a backend.`);
}

export const backend = chosenBackend();
