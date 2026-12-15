/** The one place errors are reported; crash reporting (e.g. Sentry) plugs in here. */
export function reportError(error: unknown): void {
  console.error(error);
}
