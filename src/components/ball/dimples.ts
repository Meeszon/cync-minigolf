// The golf ball's dimples, as in the App walkthrough: 362 dimples on an icosahedral (geodesic)
// layout, like a real ball. The shader carves each dimple as a round bowl and needs, for any
// direction, the two nearest dimple centres. Those come from a lookup map made once here:
// an equirectangular image whose texels hold the nearest centre (left half) and the second
// nearest (right half), packed as RGB directions.

/** Each face of the icosahedron is split this many times: 10 × 6² + 2 = 362 dimples. */
const FREQUENCY = 6;

/** Texels per half of the lookup map: about 0.7 degrees each, like the walkthrough's cube map. */
export const DIMPLE_MAP_WIDTH = 512;
export const DIMPLE_MAP_HEIGHT = 256;

export type Direction = [number, number, number];

/** The dimple centres, unit vectors. */
export function dimpleCentres(frequency = FREQUENCY): Direction[] {
  const g = (1 + Math.sqrt(5)) / 2;
  const v: Direction[] = [
    [-1, g, 0],
    [1, g, 0],
    [-1, -g, 0],
    [1, -g, 0],
    [0, -1, g],
    [0, 1, g],
    [0, -1, -g],
    [0, 1, -g],
    [g, 0, -1],
    [g, 0, 1],
    [-g, 0, -1],
    [-g, 0, 1],
  ];
  const faces = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];
  const points: Direction[] = [];
  const seen = new Set<string>();
  for (const [a, b, c] of faces) {
    for (let i = 0; i <= frequency; i++) {
      for (let j = 0; j <= frequency - i; j++) {
        const k = frequency - i - j;
        const p = [0, 1, 2].map((d) => i * v[a][d] + j * v[b][d] + k * v[c][d]);
        const l = Math.hypot(p[0], p[1], p[2]);
        const q: Direction = [p[0] / l, p[1] / l, p[2] / l];
        const key = q.map((x) => x.toFixed(4)).join(',');
        if (!seen.has(key)) {
          seen.add(key);
          points.push(q);
        }
      }
    }
  }
  return points;
}

/**
 * The bowl radius (chord length): a little over half the dimple spacing, so neighbours meet in a
 * thin ridge with almost no flat land between them.
 */
export function dimpleRadius(count: number): number {
  return 0.55 * Math.sqrt((8 * Math.PI) / (Math.sqrt(3) * count));
}

/** The direction at the centre of texel (i, j) of a width × height equirectangular map. */
export function texelDirection(i: number, j: number, width: number, height: number): Direction {
  const lon = ((i + 0.5) / width - 0.5) * 2 * Math.PI;
  const lat = ((j + 0.5) / height) * Math.PI;
  const s = Math.sin(lat);
  return [Math.cos(lon) * s, Math.cos(lat), Math.sin(lon) * s];
}

/** Packs a unit vector component into a byte, as the shader unpacks it (byte / 255 × 2 − 1). */
export function packUnit(x: number): number {
  return Math.round(127.5 + 127.5 * x);
}

export interface DimpleMap {
  /** Texels per half: the map image is twice this wide. */
  width: number;
  height: number;
  /** RGBA bytes, (2 × width) × height. */
  pixels: Uint8Array;
}

/**
 * Builds the dimple lookup map. Walks each row of texels and finds the nearest centre by a local
 * search on the dimples' neighbour graph (starting from the previous texel's answer); the second
 * nearest is always one of the nearest's neighbours. About 20 dot products a texel.
 */
export function buildDimpleMap(
  width = DIMPLE_MAP_WIDTH,
  height = DIMPLE_MAP_HEIGHT,
  frequency = FREQUENCY,
): DimpleMap {
  const centres = dimpleCentres(frequency);
  const n = centres.length;
  const dot = (a: Direction, b: Direction) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // Neighbours: every centre within 1.5 dimple spacings.
  const spacing = Math.sqrt((8 * Math.PI) / (Math.sqrt(3) * n));
  const minDot = Math.cos(1.5 * spacing);
  const neighbours: number[][] = centres.map((a, i) =>
    centres.flatMap((b, j) => (j !== i && dot(a, b) > minDot ? [j] : [])),
  );

  const pixels = new Uint8Array(2 * width * height * 4);
  let best = 0;
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const d = texelDirection(i, j, width, height);
      // Nearest: hill-climb from the last answer.
      let bestDot = dot(centres[best], d);
      for (;;) {
        let moved = false;
        for (const k of neighbours[best]) {
          const kd = dot(centres[k], d);
          if (kd > bestDot) {
            bestDot = kd;
            best = k;
            moved = true;
          }
        }
        if (!moved) break;
      }
      let second = neighbours[best][0];
      let secondDot = -2;
      for (const k of neighbours[best]) {
        const kd = dot(centres[k], d);
        if (kd > secondDot) {
          secondDot = kd;
          second = k;
        }
      }
      const a = (j * 2 * width + i) * 4;
      const b = a + width * 4;
      for (let c = 0; c < 3; c++) {
        pixels[a + c] = packUnit(centres[best][c]);
        pixels[b + c] = packUnit(centres[second][c]);
      }
      pixels[a + 3] = 255;
      pixels[b + 3] = 255;
    }
  }
  return { width, height, pixels };
}
