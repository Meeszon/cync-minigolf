export const BLADE = { x: 24.5, y: 8.9, z: 3, edge: 0.9, corner: 4.2, taper: 0.05, rocker: 3 };
const SOLE = { x: 18, y: 3.4, z: 7, back: -7, edge: 1.4, corner: 4 };
const INSERT = { x: 13, y: 5, at: [-2.4, 9], corner: 1.6, groove: 1.7 };
const SHAFT = { from: [17, 13, -0.4], to: [24, 59, -0.4], radius: 1.1 };
const HOSEL = { end: 0.17, radius: 1.75 };
const SIGHT = { half: 0.5, from: -BLADE.z + 0.3, to: BLADE.z - 1 };
const GRIP = { start: 0.55, radius: 2.2 };

export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => {
  const length = Math.hypot(...a);
  return a.map((v) => v / length);
};
export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function roundedBox(x, z, halfX, halfZ, radius) {
  const qx = Math.abs(x) - halfX + radius;
  const qz = Math.abs(z) - halfZ + radius;
  return Math.min(Math.max(qx, qz), 0) + Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - radius;
}

function slab(plan, y, half, edge) {
  const dx = plan + edge;
  const dy = Math.abs(y) - half + edge;
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - edge;
}

function along([x, y, z]) {
  const { from, to } = SHAFT;
  const line = add(to, from, -1);
  const t = clamp(dot(add([x, y, z], from, -1), line) / dot(line, line));
  return { t, distance: Math.hypot(...add([x, y, z], add(from, line, t), -1)) };
}

export function milledAt([x, y, z]) {
  if (z < BLADE.z - 0.2) return 0;
  const inside = roundedBox(x - INSERT.at[0], y - INSERT.at[1], INSERT.x, INSERT.y, INSERT.corner);
  const groove = 0.5 + 0.5 * Math.cos((2 * Math.PI * (y - INSERT.at[1])) / INSERT.groove);
  return smooth(0.15, -0.15, inside) * mix(0.35, 1, groove);
}

function bladePlan(x, y) {
  const height = 2 * BLADE.y;
  const sole = BLADE.rocker * Math.abs(x / BLADE.x) ** 2.4;
  const top = height * (1 - BLADE.taper * (x / BLADE.x + 1));
  const level = ((y - sole) / (top - sole)) * height;
  return roundedBox(x, level - BLADE.y, BLADE.x, BLADE.y, BLADE.corner) * 0.85;
}

export function parts(p) {
  const [x, y, z] = p;
  const blade = slab(bladePlan(x, y), z, BLADE.z, BLADE.edge);
  const sole = slab(
    roundedBox(x, z - SOLE.back, SOLE.x, SOLE.z, SOLE.corner),
    y - SOLE.y,
    SOLE.y,
    SOLE.edge,
  );
  const head = Math.min(blade, sole);
  const { t, distance } = along(p);
  const shaft = Math.min(
    distance - SHAFT.radius,
    Math.max(distance - HOSEL.radius, (t - HOSEL.end) * 40),
  );
  const grip =
    t > GRIP.start - 0.05 ? Math.max(distance - GRIP.radius, (GRIP.start - t) * 40) : 1e3;
  return { head, shaft, grip };
}

export function scene(p) {
  return Math.min(...Object.values(parts(p)));
}

export const onSightLine = ([x, y, z]) =>
  Math.abs(x - INSERT.at[0]) < SIGHT.half && y > 14 && z > SIGHT.from && z < SIGHT.to;
