// Links no files, so a clone runs on the free fonts; metro resolves this to the generated file when
// assets/fonts/licensed/ has them (assets/fonts/README.md).
export type LicensedFontAssets = Readonly<Record<string, number>>;

export const licensedFontAssets: LicensedFontAssets = {};
