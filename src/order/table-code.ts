const MAX_TABLE = 999;

export const isTable = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_TABLE;

/**
 * A bare number, or text or a link with "table" before it; a 4-digit join code is no table.
 * OPEN: Table code contents.
 */
export function tableFrom(data: string): number | null {
  const match =
    /^\s*(\d{1,3})\s*$/.exec(data) ??
    /(?:^|[^a-z])table(?:[\s=/:#_-]|%20)*(\d{1,3})(?!\d)/i.exec(data);
  const table = match ? Number(match[1]) : null;
  return isTable(table) ? table : null;
}
