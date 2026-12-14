export const CROWN_PATH = 'M4 9l7.5 6.5L18 3l6.5 12.5L32 9l-3 16H7z';
export const CROWN_GOLD = '#F2B33D';
export const CROWN_BOX = { width: 36, height: 28 } as const;

export function crownHeight(width: number): number {
  return Math.round((width * CROWN_BOX.height) / CROWN_BOX.width);
}
