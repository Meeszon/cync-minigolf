export const RACE = {
  top: 26,
  bottom: 34,
  headRadius: 14,
  gutterLeft: 30,
  gutterRight: 26,
  totalGap: 5,
  crownLift: 22,
  perHoleShort: 650,
  perHoleLong: 480,
  zoomBack: 900,
  minPlot: 180,
  maxPlot: 400,
  fade: 14,
} as const;

export interface RaceGeometry {
  holes: number;
  lo: number;
  hi: number;
  width: number;
  plot: number;
  height: number;
  x0: number;
  x1: number;
  fitW: number;
  zoomW: number;
  anchor: number;
}

/** 0 replaying, 1 at rest, 2 scrubbing. */
type RaceMode = 0 | 1 | 2;

/** `played` counts holes, fractional while a hole is replayed. */
export interface RaceFrame {
  played: number;
  holeWidth: number;
  scroll: number;
  mode: RaceMode;
}

export function raceGeometry(
  width: number,
  plot: number,
  race: { holes: number; lo: number; hi: number },
): RaceGeometry {
  const { headRadius: hr, gutterLeft, gutterRight } = RACE;
  const x0 = gutterLeft + hr + 4;
  const x1 = width - hr - 2 - gutterRight;
  const holes = Math.max(1, race.holes);
  return {
    holes,
    lo: race.lo,
    hi: race.hi === race.lo ? race.lo + 1 : race.hi,
    width,
    plot,
    height: RACE.top + plot + RACE.bottom,
    x0,
    x1,
    fitW: (x1 - x0) / holes,
    zoomW: (x1 - x0) / Math.min(9, holes),
    anchor: x0 + (x1 - x0) * 0.6,
  };
}

export function replayLength(holes: number): number {
  'worklet';
  const per = holes > 9 ? RACE.perHoleLong : RACE.perHoleShort;
  return holes * per + (holes > 9 ? RACE.zoomBack : 0);
}

export function restFrame(g: RaceGeometry): RaceFrame {
  'worklet';
  return { played: g.holes, holeWidth: g.fitW, scroll: 0, mode: 1 };
}

function follow(g: RaceGeometry, played: number, mode: RaceMode): RaceFrame {
  'worklet';
  const span = g.x1 - g.x0;
  const scroll = Math.min(
    Math.max(g.x0 + played * g.zoomW - g.anchor, 0),
    Math.max(0, g.holes * g.zoomW - span),
  );
  return { played, holeWidth: g.zoomW, scroll, mode };
}

export function startFrame(g: RaceGeometry): RaceFrame {
  'worklet';
  return g.holes > 9 ? follow(g, 0, 0) : { played: 0, holeWidth: g.fitW, scroll: 0, mode: 0 };
}

export function replayFrame(g: RaceGeometry, ms: number): RaceFrame {
  'worklet';
  const per = g.holes > 9 ? RACE.perHoleLong : RACE.perHoleShort;
  const travel = g.holes * per;
  if (ms < travel) {
    const q = (Math.max(0, ms) / travel) * g.holes;
    const k = Math.floor(q);
    const f = q - k;
    const played = k + f * f * (3 - 2 * f);
    return g.holes > 9 ? follow(g, played, 0) : { played, holeWidth: g.fitW, scroll: 0, mode: 0 };
  }
  if (g.holes > 9 && ms < travel + RACE.zoomBack) {
    const u = (ms - travel) / RACE.zoomBack;
    const e = 1 - Math.pow(1 - u, 3);
    const holeWidth = g.zoomW + (g.fitW - g.zoomW) * e;
    return {
      played: g.holes,
      holeWidth,
      scroll: Math.max(0, g.x0 + g.holes * holeWidth - g.x1),
      mode: 0,
    };
  }
  return restFrame(g);
}

export function scrubFrame(g: RaceGeometry, hole: number): RaceFrame {
  'worklet';
  return { played: Math.min(g.holes, Math.max(0, hole)), holeWidth: g.fitW, scroll: 0, mode: 2 };
}

export function holeAt(g: RaceGeometry, x: number): number {
  'worklet';
  return Math.min(g.holes, Math.max(0, Math.round((x - g.x0) / g.fitW)));
}

export function raceX(g: RaceGeometry, f: RaceFrame, p: number): number {
  'worklet';
  return g.x0 + p * f.holeWidth - f.scroll;
}

export function raceY(g: RaceGeometry, v: number): number {
  'worklet';
  return RACE.top + ((v - g.lo) * g.plot) / (g.hi - g.lo);
}

export interface RaceHeads {
  x: number;
  y: number[];
  leader: number;
  crownY: number;
  hole: number;
}

/** `order` is each line's final place (0 best); it breaks ties. */
export function headsAt(
  g: RaceGeometry,
  lines: number[][],
  order: number[],
  f: RaceFrame,
): RaceHeads {
  'worklet';
  const p0 = Math.min(Math.max(Math.floor(f.played + 1e-6), 0), g.holes);
  const p1 = Math.min(g.holes, p0 + 1);
  const u = f.played - p0;
  const n = lines.length;
  const vals: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = lines[i][p0] + (lines[i][p1] - lines[i][p0]) * u;
    vals.push(v);
    ys.push(raceY(g, v));
  }
  let leader = 0;
  for (let i = 1; i < n; i++) {
    if (vals[i] < vals[leader] || (vals[i] === vals[leader] && order[i] < order[leader]))
      leader = i;
  }

  // Balls closer than their width spread evenly round their cluster's middle.
  const gap = RACE.headRadius * 2 + 1;
  const idx: number[] = [];
  for (let i = 0; i < n; i++) idx.push(i);
  idx.sort((a, b) => {
    if (ys[a] !== ys[b]) return ys[a] - ys[b];
    if (a === leader) return -1;
    if (b === leader) return 1;
    return order[a] - order[b];
  });
  const members: number[][] = [];
  const centres: number[] = [];
  for (let k = 0; k < n; k++) {
    members.push([idx[k]]);
    centres.push(ys[idx[k]]);
  }
  const ext = (c: number) => ((members[c].length - 1) * gap) / 2;
  let again = true;
  while (again) {
    again = false;
    for (let c = 0; c < members.length - 1; c++) {
      if (centres[c + 1] - ext(c + 1) - (centres[c] + ext(c)) < gap) {
        const merged = members[c].concat(members[c + 1]);
        let sum = 0;
        for (let m = 0; m < merged.length; m++) sum += ys[merged[m]];
        members.splice(c, 2, merged);
        centres.splice(c, 2, sum / merged.length);
        again = true;
        break;
      }
    }
  }
  const lo = RACE.top - 2;
  const hi = RACE.top + g.plot + 2;
  const out: number[] = ys.slice();
  for (let c = 0; c < members.length; c++) {
    const e = ext(c);
    const centre = Math.min(Math.max(centres[c], lo + e), Math.max(lo + e, hi - e));
    for (let j = 0; j < members[c].length; j++) out[members[c][j]] = centre - e + j * gap;
  }
  return {
    x: raceX(g, f, f.played),
    y: out,
    leader,
    crownY: out[leader] - RACE.crownLift,
    hole: Math.min(g.holes, Math.max(0, Math.round(f.played))),
  };
}

export function axisLabelAt(
  g: RaceGeometry,
  f: RaceFrame,
  q: number,
): { x: number; shown: boolean; current: boolean } {
  'worklet';
  const p0 = Math.min(Math.max(Math.floor(f.played + 1e-6), 0), g.holes);
  const rest = f.mode === 1;
  const every = f.holeWidth >= 26;
  const current = !rest && q === p0;
  const labelled = every || q % 2 === 0;
  const x = raceX(g, f, q);
  const inView = x > RACE.gutterLeft + 10 && x < g.width - 6;
  const shown = inView && (current || (labelled && (rest || every || Math.abs(q - p0) > 1)));
  return { x, shown, current };
}
