import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const require = createRequire(import.meta.url);
const CanvasKit = await require('canvaskit-wasm/bin/full/canvaskit.js')({
  locateFile: (file) => resolve(root, 'node_modules/canvaskit-wasm/bin/full', file),
});

const DENSITY = 3;
const SAMPLES = 4;
const QUALITY = 86;

const VIEW = { width: 80, height: 68, left: -34, top: 57 };
const TILT = (13 * Math.PI) / 180;
const CASE = { x: 27, y: 24, z: 9, corner: 13, edge: 2.8 };
const WINDOW = { x: 23.8, y: 20.8, corner: 10.6, depth: 1.4, lip: 0.8 };

const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => a.map((v) => v / Math.hypot(...a));
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const RIGHT = [1, 0, 0];
const TO_EYE = [0, Math.sin(TILT), Math.cos(TILT)];
const UP = [0, Math.cos(TILT), -Math.sin(TILT)];
const AWAY = TO_EYE.map((v) => -v);
const inView = (x, y, z) => unit(add(add(add([0, 0, 0], RIGHT, x), UP, y), TO_EYE, z));
const LIGHT = inView(-0.5, 0.68, 0.7);

function roundedBox(x, y, halfX, halfY, radius) {
  const qx = Math.max(Math.abs(x) - halfX + radius, 0);
  const qy = Math.max(Math.abs(y) - halfY + radius, 0);
  const inside = Math.min(Math.max(Math.abs(x) - halfX, Math.abs(y) - halfY) + radius, 0);
  return inside + (qx ** 2.4 + qy ** 2.4) ** (1 / 2.4) - radius;
}

function slab(plan, z, half, edge) {
  const dx = plan + edge;
  const dz = Math.abs(z) - half + edge;
  return Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) - edge;
}

function smoothMax(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + (h * h * k) / 4;
}

const windowAt = (x, y) => roundedBox(x, y - CASE.y - 0.4, WINDOW.x, WINDOW.y, WINDOW.corner);

function scene([x, y, z]) {
  const body = slab(roundedBox(x, y - CASE.y, CASE.x, CASE.y, CASE.corner), z, CASE.z, CASE.edge);
  const hole = Math.max(windowAt(x, y), CASE.z - WINDOW.depth - z);
  return smoothMax(body, -hole, WINDOW.lip);
}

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
  for (let i = 0; i < 60 && t < 70 && light > 0; i++) {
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

function shade(p) {
  const normal = normalAt(p);
  const sun = Math.max(0, dot(normal, LIGHT)) * lit(add(p, normal, 0.05), 7);
  const sky = 0.5 + 0.5 * dot(normal, UP);
  const around = open(p, normal);
  const half = unit(add(LIGHT, TO_EYE));
  const gloss = 0.05 * Math.max(0, dot(normal, half)) ** 34;
  const floor = smooth(CASE.z - WINDOW.depth + 0.9, CASE.z - WINDOW.depth + 0.4, p[2]);
  const inHole = windowAt(p[0], p[1]) < 0.2 ? floor : 0;
  const tone = (0.68 + 0.13 * sky + 0.2 * sun) * mix(0.72, 1, around) + gloss;
  return [0.985, 1, 0.99].map((tint, i) => mix(tone * tint, [0.07, 0.09, 0.085][i], inHole));
}

const pointAt = (px, py) => {
  const origin = add([0, 0, 0], TO_EYE, 80);
  return add(add(origin, RIGHT, VIEW.left + px / DENSITY), UP, VIEW.top - py / DENSITY);
};

function sample(px, py) {
  const from = pointAt(px, py);
  const t = march(from, AWAY, 170);
  const p = t === null ? null : add(from, AWAY, t);
  if (p && p[1] > 0) return [...shade(p), 1];
  const ground = add(from, AWAY, from[1] / TO_EYE[1]);
  const near = smooth(46, 26, Math.hypot(ground[0], ground[2]));
  const dark =
    0.42 * near * (1 - lit(add(ground, [0, 1, 0], 0.02), 1.1)) +
    0.3 * (1 - open(ground, [0, 1, 0]));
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

const width = VIEW.width * DENSITY;
const height = VIEW.height * DENSITY;
const image = CanvasKit.MakeImage(
  {
    width,
    height,
    colorType: CanvasKit.ColorType.RGBA_8888,
    alphaType: CanvasKit.AlphaType.Unpremul,
    colorSpace: CanvasKit.ColorSpace.SRGB,
  },
  render(width, height),
  4 * width,
);
const bytes = image.encodeToBytes(CanvasKit.ImageFormat.WEBP, QUALITY);
writeFileSync(new URL('case.webp', import.meta.url), bytes);
console.log(`case.webp (${width} × ${height}, ${bytes.length} bytes)`);
