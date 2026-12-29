const LEAST_PAD = 6;
const OWN_PAD = 16;
const WIDEST = 0.62;

export const labelPad = LEAST_PAD;

export function segmentColumns(
  labels: readonly number[],
  room: number,
): { widths: number[]; scrolls: boolean } {
  const equal = room / labels.length;
  if (labels.every((label) => label + 2 * LEAST_PAD <= equal)) {
    return { widths: labels.map(() => equal), scrolls: false };
  }
  const own = labels.map((label) => Math.min(label + 2 * OWN_PAD, room * WIDEST));
  const spare = room - own.reduce((sum, width) => sum + width, 0);
  return spare < 0
    ? { widths: own, scrolls: true }
    : { widths: own.map((width) => width + spare / own.length), scrolls: false };
}

export const columnStarts = (widths: readonly number[]): number[] =>
  widths.map((_, i) => widths.slice(0, i).reduce((sum, width) => sum + width, 0));

export function columnAt(values: readonly number[], position: number): number {
  'worklet';
  const last = values.length - 1;
  const at = Math.min(last, Math.max(0, position));
  const from = Math.floor(at);
  const to = Math.min(last, from + 1);
  return values[from] + (values[to] - values[from]) * (at - from);
}

export function scrollToShow(
  x: number,
  column: { start: number; width: number },
  view: number,
  beside: number,
): number {
  const least = column.start + column.width + beside - view;
  const most = Math.max(0, column.start - beside);
  return Math.min(most, Math.max(least, x));
}
