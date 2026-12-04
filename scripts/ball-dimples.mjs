/**
 * Writes assets/ball/dimples.png: the golf ball's dimple lookup map (see
 * src/components/ball/dimples.ts). Building it takes about 40 ms in Node but far longer on a
 * phone's JS engine, so it ships as an image instead. Run again only if the dimple layout or the
 * map size changes: `npm run ball:dimples` (Node 22.18 or later, which runs TypeScript as is).
 */
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

import {
  buildDimpleMap,
  DIMPLE_MAP_HEIGHT,
  DIMPLE_MAP_WIDTH,
} from '../src/components/ball/dimples.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'assets', 'ball', 'dimples.png');

const map = buildDimpleMap(DIMPLE_MAP_WIDTH, DIMPLE_MAP_HEIGHT);
const width = 2 * map.width;
const height = map.height;

// RGB, no alpha (the map is opaque): one filter byte (0, none) before each row.
const raw = Buffer.alloc(height * (1 + width * 3));
for (let y = 0; y < height; y++) {
  const row = y * (1 + width * 3);
  for (let x = 0; x < width; x++) {
    const from = (y * width + x) * 4;
    const to = row + 1 + x * 3;
    raw[to] = map.pixels[from];
    raw[to + 1] = map.pixels[from + 1];
    raw[to + 2] = map.pixels[from + 2];
  }
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

const header = Buffer.alloc(13);
header.writeUInt32BE(width, 0);
header.writeUInt32BE(height, 4);
header[8] = 8; // bit depth
header[9] = 2; // colour type: RGB
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', header),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`Wrote ${out} (${width} × ${height}, ${png.length} bytes)`);
