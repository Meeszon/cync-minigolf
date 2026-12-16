import type { Backend } from './backend';

export type * from './backend';

// A literal env check around the require, so another backend drops the fake from the bundle.
function chosenBackend(): Backend {
  if (process.env.EXPO_PUBLIC_BACKEND === undefined || process.env.EXPO_PUBLIC_BACKEND === 'fake') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('./fake-backend') as typeof import('./fake-backend')).fakeBackend;
  }
  throw new Error(`EXPO_PUBLIC_BACKEND "${process.env.EXPO_PUBLIC_BACKEND}" is not a backend.`);
}

export const backend = chosenBackend();
