# Receipt link page

The intro everyone sees after scanning the receipt's QR: a standalone static page,
`public/join-link.html`, that the host serves for `/j/<code>` (OPEN: Web host for receipt links).
It loads none of the app. DECISIONS › The playthrough on the iPhone 13 mini has the why (and The
receipt link page without the app, why it is static).

The design is an exact copy of Runbuds' "How it works" (owner, 28 Dec): only the ground, the type,
the pictures and the words are ours. Reference: https://mobbin.com/screens/b7557394-bd81-414d-b6ee-fcf529fad7af,
393 × 852; its motion is in that flow's Video tab, 6.6 to 14.9 s.

## What it shows

"How it works", "Setup takes 1-2 min", the steps, each with a picture, and one white Start playing
button. The venue's mark is on the ball in the second picture:

1. Choose your course (only at a venue with a course picker: PAR)
2. Pick the ball you’re holding and add your name
3. Just putt, we count your strokes
4. Order drinks to your hole

The words live only in the page (English). The page's title is "Round <code>".

## Where the buttons go

- **An iPhone, iPad or iPod** user agent, or a Mac one with touch (iPadOS reports a Mac): Start
  playing opens the App Clip, with a quiet Continue in browser under it, to the web app's
  `/join/<code>`.
- **Anything else:** Start playing goes to `/join/<code>`. There is no Continue in browser.
- **A link without a 4-digit code** never shows the page: it replaces itself at once, before it draws
  or loads a font, with the web app (`/`).
- A code typed in the app never sees the page.

The App Clip link is the page's `app-clip-url` meta with `{code}` replaced (OPEN: App Clip link from
the landing page); empty, the page's own link. `npm run receipt` fills it with Expo Go on Metro
(`exp://<host>:<port>/--/j/{code}`) and the `web-app` meta with the web app on Metro. The
`link-query` meta is added to both links; the receipt server puts the laptop console's address there
(`?console=<host>:<port>`), empty on a real host.

## The venue

The page knows only what its server fills in. `npm run receipt` (`scripts/receipt/link-page.ts`)
fills it for the code's venue (its first digit) from `src/venue/looks.ts`:

- `venue-look`: the ground, its top colour and the ink, as JSON; and `theme-color`.
- `course-picker`: `false` takes the course step out.
- the `#mark` symbol, which the ball and the third course card draw.
- the `venue-type` style: the venue's font faces, and the size, line height and tracking of each part
  (`scripts/receipt/link-type.ts`).

On a real host nothing is filled in, so the static page is PAR's: four steps, with PAR's ground, ink
and mark, copied by hand from `looks.ts`, and its type from `link-type.ts` (when they change, change
the page too; a test compares the type). Its ground is then
the one the app last showed (`page.ground` in localStorage), if any. A build for another venue has to
fill in the same four things.

## Measurements

Read from the reference's pixels at 3×, in points. The page matches each within 1, but for the type.

- **Type:** the venue's own (Type, below), sized to look as big and as heavy as the reference's Clash
  Display. All white; the button label is the venue's ink. The name (13) and the count (17) in the pictures
  are in the face the venue sets its figures in (`--type`); the count in Purple's print colour.
- **Header:** centred. The title's box starts 24.4 under the safe area; 25 between title and line.
- **Steps:** side margins 30. Pictures are centred 68 from the left edge, words start at 132. A row is at
  least 52 high, 30 apart, picture and words centred on each other. The free height is split 114 above
  the list to 128 under it.
- **Button:** 60 high, full width, 47 above the bottom edge, ends with iOS's smoothed corners. No shadow.
- **Continue in browser:** like the line under the title, in the 47 under the button, 44 high. Not in the reference.
- Lines break evenly (`text-wrap: balance`), so no word stands alone; the reference breaks greedily.
  "we count" stays together.

The pictures are small pieces of our own app (owner, 28 Dec: the reference's shapes showed its features,
not ours), in a 52 square that they may overhang by about 10. All are lit from the top left:

- **Course** (Pick your course): the islands as the picker shows them, the chosen one 49 × 53.5, the other
  at 0.42 and 60% beside it, over the picker's two dots. `public/intro-fern.webp` and `intro-slate.webp`
  are 3× copies of `assets/courses/`, a little brighter and sharper.
- **Ball** (Pick your ball, Your name): the 42 ball with the venue's mark in Purple's print colour, "Kim"
  under it.
- **Putt** (the round): a 30 ball with its stroke count printed on it, by a 42 wide cup with a flag.
- **Drinks** (Order): the menu's cola bottle standing in the same cup.

`public/intro-ball.webp` is the app's ball shader without a print, 12 frames of 6° about the axis it rolls
on. The dimples repeat every 72° about that axis, so the 12 frames loop. `intro-cup.webp` is the app's cup
shader. The five images are 46 KB. The mark, the count and the name are live, in the page's font.

## Type

Each part is set in the role the app gives such text: the title in the display face, the line and the
steps in body, the button in label. Weights are the ones whose stems are closest to the reference's
(5.4 in the title, 2.6 in steps and button). Sizes sit between the same x-height and the same line
width.

| | Title | Line | Steps | Button |
| --- | --- | --- | --- | --- |
| Reference (Clash Display) | 600 at 36 | 400 at 20 | 500 at 24 | 500 at 24 |
| PAR, CYNC | Unbounded SemiBold 30, tracking -0.016 em | Lexend Regular 19 | Lexend Medium 22.5 | Unbounded Regular 20 |
| Sand Valley | DM Serif Display 38 | Hanken Grotesk Regular 20 | Hanken Grotesk SemiBold 24 | Rubik Medium 23 |
| Tap Ins | New Kansas SemiBold 34, tracking 0.035 em | Area Bold 18.5 | Area Extrabold 22 | Area Extrabold 22, tracking 0.025 em |
| Tap Ins, no licensed files | Fraunces SemiBold 34, tracking 0.035 em | Hanken Grotesk Bold 20 | Hanken Grotesk ExtraBold 24 | Hanken Grotesk ExtraBold 24, tracking 0.025 em |

Line heights are the reference's in points at every venue (41, 23, 27.4, 27.4), so the rows never move.
New Kansas sits high in its line, so its title is 3 lower. Area's trial has no comma, ’ or +: Hanken
Grotesk ExtraBold draws them.

The page loads only its venue's faces, all from its own server. The open ones are Latin subsets in
`public/fonts/` (`python -m fontTools.subset` of the `@expo-google-fonts` file with the Google Fonts
Latin range, `--layout-features='*' --flavor=woff2`; needs `brotli`). The licensed ones are never
committed: `npm run receipt` serves them from `assets/fonts/licensed/` when all of them are there (OPEN:
Licensed fonts in EAS builds). Without its fonts the page uses the system's, at the same sizes, and
still fits.

## Room

With four steps it fits 375 × 628 without scrolling: the iPhone 13 mini in Safari with its bars
showing. Only the free height above and under the list gives way there, to 35 and 38. On a shorter
screen the page scrolls. Wider than a phone, the content stays 333 wide.

## Safari's bars

**Not verified on a device.** Safari can't read a gradient. It colours the area behind its bars from
the background *colour* of `html` and `body` (`LocalFrameView::documentBackgroundColor`), unless a
fixed element at that edge, at least 90% of the width and over 10 px high, has a colour of its own
(`fixedContainerEdges`, same file, WebKit main, read 28 Dec). Safari 26 ignores `theme-color`. The old page's only
colour was the ground's top one, on `html`, and its fixed buttons were too narrow to count, so the
bar at the bottom most likely got the light top colour under the dark end of the ground.

Now `html` has the ground's bottom colour, and a 12 px fixed strip at each edge has the colour of the
ground there. They are real elements: Safari's hit test skips pseudo-elements. `theme-color` stays
for older Safari's status bar.

## Motion

CSS only. All but the pictures' own moves is measured from the reference's recording at 60 frames a
second. It starts once the type is in, or after 1 s. Times are from the start, with four steps:

| What | Starts | Lasts | How |
| --- | --- | --- | --- |
| Title, line and first step | 0 | 500 ms | fade, ease-in-out, nothing moves |
| Each next step | 700 ms after the one before | 500 ms | the same fade |
| Course | 2420 | 800 ms | one swipe of the picker: Slate comes to the middle, Fern steps aside, the dot follows |
| Button and link | 2840 | 700 ms | up 110 with a fade, a spring (response 0.38, damping 0.72) that goes 4 past |
| Ball | 3520 | 700 ms | the ball in the middle comes forward, the blue and orange ones go behind it, then the name comes in |
| Putt | 4620 | 1100 ms | the ball rolls half a turn up to the cup, slowing down; the 1 goes round the back and a 2 comes up |
| Drinks | 6120 | 800 ms | the bottle rises 37 out of the cup and settles, about 1 past |

With three steps the button comes 700 ms earlier, and what follows the course 1100 ms earlier still. It
all plays once: the recording shows no repeat in the 1.6 s before the button is tapped. A press dims the
button's label to 0.47. Reduce Motion: everything is there at once, nothing moves.
