import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const expo = spawn(
  process.execPath,
  [require.resolve('expo/bin/cli'), 'start', ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    env: { ...process.env, EXPO_PUBLIC_DEMO: '1' },
  },
);
expo.on('exit', (code) => process.exit(code ?? 0));
