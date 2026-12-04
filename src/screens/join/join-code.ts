/** A join code is 4 digits. */
export const JOIN_CODE_LENGTH = 4;

/**
 * The join code in a scanned QR: the last run of exactly 4 digits, so both a bare code ("4821")
 * and a link that carries it ("https://…/join?code=4821") work. Null when there is none.
 *
 * OPEN: QR contents. What the receipt's QR holds is not decided yet.
 */
export function joinCodeFromQr(data: string): string | null {
  const runs = data.match(/\d+/g) ?? [];
  const codes = runs.filter((run) => run.length === JOIN_CODE_LENGTH);
  return codes.at(-1) ?? null;
}
