export const JOIN_CODE_LENGTH = 4;

/**
 * The last run of exactly 4 digits, so a bare code and a link that carries one both work.
 * OPEN: QR contents.
 */
export function joinCodeFromQr(data: string): string | null {
  const runs = data.match(/\d+/g) ?? [];
  const codes = runs.filter((run) => run.length === JOIN_CODE_LENGTH);
  return codes.at(-1) ?? null;
}
