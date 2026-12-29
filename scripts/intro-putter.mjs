import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  BLADE,
  add,
  dot,
  unit,
  clamp,
  mix,
  smooth,
  parts,
  scene,
  milledAt,
  onSightLine,
} from './intro-putter-shape.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, process.argv[2] ?? 'public');
const require = createRequire(import.meta.url);
const CanvasKit = await require('canvaskit-wasm/bin/full/canvaskit.js')({
  locateFile: (file) => resolve(root, 'node_modules/canvaskit-wasm/bin/full', file),
});

const DENSITY = 3;
const SAMPLES = 4;
const QUALITY = 86;

const VIEW = { width: 68, height: 72, left: -27, top: 57 };
const TILT = (27 * Math.PI) / 180;
const YAW = (-21 * Math.PI) / 180;

const RIGHT = [Math.cos(YAW), 0, Math.sin(YAW)];
const BACK = [-Math.sin(YAW), 0, Math.cos(YAW)];
const TO_EYE = add([0, Math.sin(TILT), 0], BACK, Math.cos(TILT));
const UP = add([0, Math.cos(TILT), 0], BACK, -Math.sin(TILT));
const inView = (x, y, z) => unit(add(add(add([0, 0, 0], RIGHT, x), UP, y), TO_EYE, z));
const LIGHT = inView(-0.5, 0.62, 0.72);

function march(from, direction, far) {
  let t = 0;
  for (let i = 0; i < 160 && t < far; i++) {
    const d = scene(add(from, direction, t));
    if (d < 0.004) return t;
    t += d * 0.85;
  }
  return null;
}

function lit(p, softness) {
  let light = 1;
  let t = 0.25;
  for (let i = 0; i < 50 && t < 70 && light > 0; i++) {
    const d = scene(add(p, LIGHT, t));
    light = Math.min(light, 0.5 + (softness * d) / t);
    t += clamp(d, 0.15, 2.5);
  }
  return smooth(0, 1, light);
}

function open(p, normal) {
  let shut = 0;
  for (const [reach, weight] of [
    [0.6, 0.5],
    [1.6, 0.3],
    [3.6, 0.14],
  ])
    shut += weight * Math.max(0, reach - scene(add(p, normal, reach)));
  return clamp(1 - shut);
}

function normalAt(p) {
  const e = 0.02;
  return unit(
    [
      [1, -1, -1],
      [-1, -1, 1],
      [-1, 1, -1],
      [1, 1, 1],
    ].reduce((sum, k) => add(sum, k, scene(add(p, k, e))), [0, 0, 0]),
  );
}

function studio(r) {
  const x = dot(r, RIGHT);
  const y = dot(r, UP);
  const z = dot(r, TO_EYE);
  const box = smooth(0.25, 0.75, dot(r, inView(-0.55, 0.75, 0.35)));
  const strip = smooth(0.8, 0.95, dot(r, inView(0.85, 0.1, 0.25))) * 0.5;
  return 0.34 + 0.4 * smooth(-0.6, 0.8, y - 0.35 * x) + 0.12 * z + 0.75 * box + strip;
}

const reflect = (normal) =>
  add(
    TO_EYE.map((v) => -v),
    normal,
    2 * dot(TO_EYE, normal),
  );

function shade(p) {
  const found = parts(p);
  const near = Math.min(...Object.values(found));
  const normal = normalAt(p);
  const diffuse = Math.max(0, dot(normal, LIGHT)) * lit(add(p, normal, 0.05), 9);
  const around = open(p, normal);
  const mirror = studio(unit(add(reflect(normal), add(p, [0, BLADE.y, 0], -1), 0.045)));
  const half = unit(add(LIGHT, TO_EYE));
  const gloss = (power) => Math.max(0, dot(normal, half)) ** power;
  if (near === found.grip) {
    const light = 0.35 + 0.9 * diffuse;
    return [0.075, 0.085, 0.083].map((v) => v * light + 0.1 * mirror ** 2 + 0.16 * gloss(12));
  }
  const chrome = near === found.shaft;
  const body = chrome ? 0.2 + 1.05 * mirror : 0.24 + 0.36 * diffuse + 0.5 * mirror;
  const tone = body * mix(0.45, 1, around) + (chrome ? 0.4 : 0.16) * gloss(chrome ? 40 : 24);
  const cut = chrome ? 1 : onSightLine(p) ? 0.16 : 1 - 0.14 * milledAt(p);
  return [tone * 0.985, tone, tone * 0.995].map((v) => v * cut);
}

const pointAt = (px, py) => {
  const origin = add([0, 0, 0], TO_EYE, 80);
  return add(add(origin, RIGHT, VIEW.left + px / DENSITY), UP, VIEW.top - py / DENSITY);
};
const AWAY = TO_EYE.map((v) => -v);

function sample(px, py) {
  const from = pointAt(px, py);
  const t = march(from, AWAY, 170);
  const p = t === null ? null : add(from, AWAY, t);
  if (p && p[1] > 0) return [...shade(p), 1];
  const ground = add(from, AWAY, from[1] / TO_EYE[1]);
  const near = smooth(34, 22, Math.hypot(ground[0], ground[2]));
  const dark =
    0.5 * near * (1 - lit(add(ground, [0, 1, 0], 0.02), 2.2)) + 0.3 * (1 - open(ground, [0, 1, 0]));
  return [0, 0, 0, clamp(dark, 0, 0.62)];
}

function render(width, height) {
  const pixels = new Uint8Array(4 * width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sum = [0, 0, 0, 0];
      for (let s = 0; s < SAMPLES * SAMPLES; s++) {
        const dx = ((s % SAMPLES) + 0.5) / SAMPLES;
        const dy = (Math.floor(s / SAMPLES) + 0.5) / SAMPLES;
        const hit = sample(x + dx, y + dy);
        for (let i = 0; i < 3; i++) sum[i] += clamp(hit[i]) * hit[3];
        sum[3] += hit[3];
      }
      const at = 4 * (y * width + x);
      for (let i = 0; i < 3; i++) pixels[at + i] = sum[3] ? (255 * sum[i]) / sum[3] : 0;
      pixels[at + 3] = (255 * sum[3]) / SAMPLES ** 2;
    }
  }
  return pixels;
}

function save(name, width, height, pixels) {
  const image = CanvasKit.MakeImage(
    {
      width,
      height,
      colorType: CanvasKit.ColorType.RGBA_8888,
      alphaType: CanvasKit.AlphaType.Unpremul,
      colorSpace: CanvasKit.ColorSpace.SRGB,
    },
    pixels,
    4 * width,
  );
  const bytes = image.encodeToBytes(CanvasKit.ImageFormat.WEBP, QUALITY);
  writeFileSync(resolve(out, name), bytes);
  console.log(`${name} (${width} × ${height}, ${bytes.length} bytes)`);
}

mkdirSync(out, { recursive: true });
const width = VIEW.width * DENSITY;
const height = VIEW.height * DENSITY;
save('intro-putter.webp', width, height, render(width, height));
