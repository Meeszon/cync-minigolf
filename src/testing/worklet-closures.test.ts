/// <reference types="node" />
/**
 * Worklets compiled as the app compiles them (babel-preset-expo for iOS), checked for what Jest
 * cannot see: Jest runs worklets as plain JS, where everything is in scope.
 *
 * A default parameter that reads the worklet's closure (`fade = MOMENT.buttonFade`) runs before
 * the closure is unpacked, so on the UI thread it throws and closes the app with no red screen
 * (the Hole in one coupon crash, DECISIONS: Hole in one after the first phone check).
 */
import { transformSync } from '@babel/core';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const SRC = join(__dirname, '..');
const preset = require.resolve('babel-preset-expo', {
  paths: [require.resolve('expo/package.json')],
});

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e): string[] => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return sources(path);
    return /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [path] : [];
  });
}

/** Each compiled worklet: its name, parameters and the closure it unpacks. */
function worklets(code: string) {
  const re = /\(function (\w*)\(([^)]*)\)\{const\[([^\]]*)\]=this\.__closure/g;
  return Array.from(code.matchAll(re), (m) => ({
    name: m[1],
    params: m[2],
    closure: m[3].split(','),
  }));
}

describe('worklets on the UI thread', () => {
  it('have no default parameter that reads their closure', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const file of sources(SRC)) {
      const src = readFileSync(file, 'utf8');
      if (!/'worklet'|useAnimatedStyle|useDerivedValue|useFrameCallback/.test(src)) continue;
      const out = transformSync(src, {
        filename: file,
        babelrc: false,
        configFile: false,
        presets: [preset],
        caller: { name: 'metro', platform: 'ios', isDev: true, bundler: 'metro' } as never,
      });
      for (const w of worklets(out?.code ?? '')) {
        checked++;
        if (!w.params.includes('=')) continue;
        const tokens = w.params.split(/[^\w$.]+/);
        if (w.closure.some((c) => tokens.some((t) => t === c || t.startsWith(`${c}.`)))) {
          bad.push(`${file.slice(SRC.length + 1)}: ${w.name}(${w.params})`);
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
    expect(bad).toEqual([]);
  }, 120_000);
});
