export const JOIN_CODE_LENGTH = 4;

// OPEN: QR contents.
export function joinCodeFromQr(data: string): string | null {
  const runs = data.match(/\d+/g) ?? [];
  const codes = runs.filter((run) => run.length === JOIN_CODE_LENGTH);
  return codes.at(-1) ?? null;
}
