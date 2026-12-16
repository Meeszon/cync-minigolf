# Fonts

## Free fonts (installed as packages, not kept here)
- **CYNC and PAR**: Unbounded (display) and Lexend (body), from Google Fonts under the OFL licence, installed through `@expo-google-fonts`.
- **PGA Frisco**: Libre Franklin (labels and body), and Besley as Clarendon Wide's stand-in, from Google Fonts under the OFL licence. The web app links Clarendon Wide from the owner's Adobe Fonts kit (`webFontKit` in the venue); never download or keep the kit's files.

## Licensed fonts: `licensed/`, gitignored
This repo is public, so these files are never committed. Put them in place by hand on each machine.

| Folder | Font | Licence | Source |
|---|---|---|---|
| `new-kansas/` | New Kansas, upright Thin to Black | Unknown: check that it allows embedding in an app | `new-kansas-font.zip` |
| `clarendon-wide/` | Clarendon Wide Regular and Bold (Canada Type), as `ClarendonWide-Regular.otf` and `ClarendonWide-Bold.otf` | Not bought: pgafrisco.com uses it through Adobe Fonts, which does not cover apps | Canada Type or MyFonts |
| `area/` | Area Normal: Semibold, Bold, Extrabold, Extrablack, Black | **Trial licence (Blaze Type): for trials and client presentations only. A professional licence is needed before any store release.** | `Blaze Type-Trials.zip` |

### How Tap Ins uses Area (taken from the App walkthrough)
CSS weight → file, from the walkthrough's `@font-face` ranges:
- **Body** ("Area TI" on the canvas): up to 449 Bold, 450–549 Extrabold, 550 and up Black. So 400 body text is Bold.
- **Labels** ("Area TL", the default of the `tapLabels` tweak): up to 349 Semibold, 350–449 Extrabold, 450 and up Extrablack.

Tap Ins sets its text heavier than the nominal weights suggest, so the app maps weights per role. It never uses the font's own weight names directly.

### How Tap Ins uses New Kansas
Headings and numbers. From the walkthrough's `@font-face` ranges, checked against the font files on the canvas: up to 349 Regular, 350–449 Medium, 450–649 SemiBold, 650–849 Bold, 850 and up Heavy. So 400 is Medium, 500 and 600 are SemiBold, 700 is Bold.

## How the app links the licensed fonts
A static `require()` of a missing file fails when Metro bundles, so the app never requires the licensed files directly:

1. `src/theme/fonts/licensed-fonts.ts` is committed and links no files. A fresh clone bundles this one.
2. `scripts/licensed-fonts.js` checks for the files it lists in `licensed/`. If any are there, it writes the gitignored `src/theme/fonts/licensed-fonts.generated.ts` with one `require()` per file that exists. If none are there, it deletes that file.
3. `metro.config.js` runs the script on every `expo start` and `expo export`, and resolves imports of `licensed-fonts.ts` to the generated file when it exists.
4. At runtime, `resolveFontFace()` in `src/theme/fonts/font-faces.ts` uses a licensed face if its file is linked, otherwise its free stand-in: Fraunces for New Kansas, Hanken Grotesk for Area Normal, Besley for Clarendon Wide, at the same weight. A missing Clarendon Wide Bold takes the Regular file first when that one is there.

To add the fonts on a new machine, put the folders above in `licensed/` and restart Metro with `npx expo start --clear`. `npm run fonts` relinks by hand and lists what it found. To use another licensed file, add it to the list in `scripts/licensed-fonts.js` and to `licensedFontFaces` (a test checks that the two match).

Jest always uses the committed file, so tests run on the fallbacks.
