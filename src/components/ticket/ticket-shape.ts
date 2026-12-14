export interface TicketShape {
  width: number;
  height: number;
  radius: number;
  /** Where the stub ends: the notches and the tear line sit on this seam. */
  stub: number;
  notch: number;
  /** Centre to centre of the tear line's holes. */
  tearGap: number;
  hole: number;
}

export interface TicketShadow {
  y: number;
  /** As in CSS: twice the blur's standard deviation. */
  blur: number;
  opacity: number;
}

/**
 * The tear line's holes, on the seam between the notches: evenly spaced, centred, and at least as
 * clear of each notch as of each other.
 */
export function tearHoles(height: number, notch: number, gap: number, hole: number): number[] {
  const end = notch + gap - hole;
  const count = Math.max(0, Math.floor((height - 2 * end) / gap) + 1);
  const first = (height - (count - 1) * gap) / 2;
  return Array.from({ length: count }, (_, i) => first + i * gap);
}

/**
 * The ticket's outline, notches and holes cut out (fill it even-odd), shrunk by `inset` all round.
 * A negative inset grows it, without the notches and holes: in a shadow's blur they only show as rings.
 */
export function ticketOutline(s: TicketShape, inset = 0): string {
  const x0 = inset;
  const y0 = inset;
  const x1 = s.width - inset;
  const y1 = s.height - inset;
  const r = Math.max(0, s.radius - inset);
  const cut = inset >= 0;
  // Shrunk, the notches widen and meet the new edges in a sharp corner.
  const n = s.notch + inset;
  const c = Math.sqrt(n * n - inset * inset);
  const top = cut ? `H${s.stub - c}A${n} ${n} 0 0 0 ${s.stub + c} ${y0}` : '';
  const bottom = cut ? `H${s.stub + c}A${n} ${n} 0 0 0 ${s.stub - c} ${y1}` : '';
  const outline = [
    `M${x0 + r} ${y0}${top}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}`,
    `V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}${bottom}`,
    `H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`,
  ].join('');
  if (!cut) return outline;
  const h = s.hole + inset;
  return (
    outline +
    tearHoles(s.height, s.notch, s.tearGap, s.hole)
      .map((y) => `M${s.stub - h} ${y}a${h} ${h} 0 1 0 ${2 * h} 0a${h} ${h} 0 1 0 ${-2 * h} 0Z`)
      .join('')
  );
}

const SHADOW_LAYERS = 24;

function normalTail(z: number): number {
  // Abramowitz and Stegun 7.1.26, through erfc.
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erfc =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
    Math.exp(-x * x);
  return z >= 0 ? erfc / 2 : 1 - erfc / 2;
}

/**
 * A blurred shadow as outlines grown and shrunk across the blur, each faint enough that together
 * they fall off as a Gaussian blur does from an edge (SVG filters are unreliable in react-native-svg).
 */
export function shadowLayers(shadow: TicketShadow): { inset: number; opacity: number }[] {
  const sigma = shadow.blur / 2;
  const step = (6 * sigma) / SHADOW_LAYERS;
  let under = 0;
  return Array.from({ length: SHADOW_LAYERS }, (_, i) => {
    const inset = i * step - 3 * sigma;
    const want =
      i === SHADOW_LAYERS - 1
        ? shadow.opacity
        : shadow.opacity * normalTail((-inset - step / 2) / sigma);
    const opacity = 1 - (1 - want) / (1 - under);
    under = want;
    return { inset, opacity };
  });
}
