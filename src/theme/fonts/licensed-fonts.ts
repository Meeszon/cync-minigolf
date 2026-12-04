/**
 * The licensed (paid) font files linked into the bundle, keyed by file name, e.g. 'NewKansas-Bold'.
 *
 * This committed file links none, so a fresh clone bundles and runs on the free fallback fonts.
 * When assets/fonts/licensed/ holds the files, scripts/licensed-fonts.js writes the gitignored
 * licensed-fonts.generated.ts with the same export, and metro.config.js resolves imports of this
 * file to that one. See assets/fonts/README.md.
 */
export type LicensedFontAssets = Readonly<Record<string, number>>;

export const licensedFontAssets: LicensedFontAssets = {};
