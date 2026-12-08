export const FIREWORKS = {
  sparks: 34,
  speed: 66,
  drag: 2.6,
  gravity: 46,
  life: 2.5,
  radius: 1.6,
  alpha: 0.85,
  reachX: 158,
  reachY: 215,
  side: 40,
  top: 78,
  launch: 340,
  leadBase: 420,
  leadPerPoint: 0.54,
  idleFrom: 4400,
  idleGap: 1300,
  idleJitter: 900,
  idleLead: 560,
  idleUntil: 120_000,
  colours: ['#F5CF5C', '#FFF1C9', '#FFFFFF'],
} as const;

const OPENING: readonly (readonly [number, number, number, number])[] = [
  [-92, 1.0, 1.05, 200],
  [-30, 0.78, 0.8, 1000],
  [-148, 0.85, 0.85, 1800],
  [-62, 1.06, 0.95, 2600],
  [-120, 0.8, 0.8, 3400],
];

interface Burst {
  at: number;
  lead: number;
  x: number;
  y: number;
  x0: number;
  base: number;
  cx: number;
  cy: number;
  vx: number[];
  vy: number[];
  life: number[];
  phase: number[];
  colour: number[];
  end: number;
}

export interface FireworksPlan {
  bursts: Burst[];
  end: number;
}

interface FireworksOptions {
  crownX: number;
  crownY: number;
  width: number;
  height: number;
  safeTop: number;
  delay: number;
  short: boolean;
  random: () => number;
}

export function planFireworks(o: FireworksOptions): FireworksPlan {
  const F = FIREWORKS;
  const R = o.random;
  const make = (arc: number, reach: number, size: number, atMs: number): Burst => {
    const a = (arc * Math.PI) / 180;
    const x = Math.min(
      Math.max(o.crownX + Math.cos(a) * F.reachX * reach, F.side),
      o.width - F.side,
    );
    const y = Math.max(o.safeTop + F.top, o.crownY + 50 + Math.sin(a) * F.reachY * reach);
    const base = Math.min(o.height, o.crownY + F.launch);
    const lead = (F.leadBase + Math.max(0, base - y) * F.leadPerPoint) / 1000;
    const x0 = o.crownX + (x - o.crownX) * 0.3 + (R() - 0.5) * 16;
    const burst: Burst = {
      at: atMs / 1000,
      lead,
      x,
      y,
      x0,
      base,
      cx: x0 + (x - x0) * 0.15,
      cy: y + (base - y) * 0.35,
      vx: [],
      vy: [],
      life: [],
      phase: [],
      colour: [],
      end: 0,
    };
    const off = R() * Math.PI * 2;
    for (let i = 0; i < F.sparks; i++) {
      const angle = off + (i / F.sparks) * Math.PI * 2 + (R() - 0.5) * 0.18;
      const v = F.speed * size * (0.7 + R() * 0.4) * F.drag;
      burst.vx.push(Math.cos(angle) * v);
      burst.vy.push(Math.sin(angle) * v);
      const life = F.life * (0.85 + R() * 0.3);
      burst.life.push(life);
      burst.phase.push(R() * 6.3);
      burst.colour.push(Math.floor(R() * F.colours.length));
      burst.end = Math.max(burst.end, life);
    }
    return burst;
  };

  const opening = o.short ? OPENING.slice(0, 3) : OPENING;
  const bursts = opening.map(([arc, reach, size, t]) =>
    make(arc + (R() - 0.5) * 8, reach * (0.96 + R() * 0.08), size, o.delay + t),
  );
  if (!o.short) {
    let idle = o.delay + F.idleFrom;
    while (idle < o.delay + F.idleUntil) {
      bursts.push(make(-170 + R() * 160, 0.72 + R() * 0.34, 0.7 + R() * 0.2, idle + F.idleLead));
      idle += F.idleGap + R() * F.idleJitter;
    }
  }
  const end = bursts.reduce((m, b) => Math.max(m, b.at + b.end), 0);
  return { bursts, end };
}

export function sparkAt(
  b: Burst,
  i: number,
  age: number,
): { x: number; y: number; vx: number; vy: number } {
  'worklet';
  const k = FIREWORKS.drag;
  const g = FIREWORKS.gravity;
  const decay = Math.exp(-k * age);
  const spread = (1 - decay) / k;
  const terminal = g / k;
  return {
    x: b.x + b.vx[i] * spread,
    y: b.y + terminal * age + (b.vy[i] - terminal) * spread,
    vx: b.vx[i] * decay,
    vy: terminal + (b.vy[i] - terminal) * decay,
  };
}

export function sparkLook(b: Burst, i: number, age: number): { alpha: number; radius: number } {
  'worklet';
  const t = age / b.life[i];
  if (t < 0 || t >= 1) return { alpha: 0, radius: 0 };
  const twinkle = 0.55 + 0.45 * Math.sin(age * 22 + b.phase[i]);
  return {
    alpha: FIREWORKS.alpha * Math.pow(1 - t, 1.5) * twinkle,
    radius: FIREWORKS.radius * (1 - 0.45 * t),
  };
}

export function streakAt(b: Burst, e: number): { x: number; y: number } {
  'worklet';
  const u = 1 - e;
  return {
    x: u * u * b.x0 + 2 * u * e * b.cx + e * e * b.x,
    y: u * u * b.base + 2 * u * e * b.cy + e * e * b.y,
  };
}
