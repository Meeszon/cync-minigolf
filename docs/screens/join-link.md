# Receipt link page

The intro everyone sees after scanning the receipt's QR: a standalone static page,
`public/join-link.html`, that the host serves for `/j/<code>` (OPEN: Web host for receipt links).
It loads none of the app. DECISIONS › The playthrough on the iPhone 13 mini has the why (and The
receipt link page without the app, why it is static).

The composition and the motion are those of Runbuds' "How it works" (owner, 28 Dec): a centred title
and line, a list with a picture left and words right, one full-width button at the foot. The sizes and
the spacing are ours, tuned for the iPhone 13 mini (owner, 28 Dec: the exact copy did not look right
there). Reference: https://mobbin.com/screens/b7557394-bd81-414d-b6ee-fcf529fad7af; its motion is in
that flow's Video tab, 6.6 to 14.9 s.

## What it shows

"How it works", "Setup takes 1-2 min", the steps, each with a picture, and one white
Start playing button. The venue's mark is printed on the balls in the second picture. The steps, a slash
where the line breaks:

1. Choose the course / you’ll play first (only at a venue with a course picker: PAR)
2. Pick your ball and / add your name
3. Just play, / we keep score
4. Order drinks, brought / to you on the course

The words are the owner's (29 Dec; why: DECISIONS) and live only in the page (English). The page's title
is "Round <code>".

## Where the button goes

There is one button, Start playing (owner, 28 Dec: no Continue in browser).

- **An iPhone, iPad or iPod** user agent, or a Mac one with touch (iPadOS reports a Mac): the first tap
  opens the App Clip. Closing the App Clip's card only returns to this page, so a second after that tap
  the button's link becomes the web app's `/join/<code>`: the next tap is the way to the browser. The
  second keeps a double tap from opening both. Nothing navigates by itself, and nothing on the page
  changes. Back from the web app, with the page out of Safari's back-forward cache, the button still goes
  to the web app; a reload starts over.
- **With no App Clip link** (`app-clip-url` empty), and on **anything else**: `/join/<code>` at once.
- **A link without a 4-digit code** never shows the page: it replaces itself at once, before it draws
  or loads a font, with the web app (`/`).
- A code typed in the app never sees the page.

The App Clip link is the page's `app-clip-url` meta with `{code}` replaced (OPEN: App Clip link from
the landing page). It must not be this page's own address: that reloads the page, which forgets the
first tap. `npm run receipt` fills it with Expo Go on Metro
(`exp://<host>:<port>/--/j/{code}`) and the `web-app` meta with the web app on Metro. The
`link-query` meta is added to both links; the receipt server puts the laptop console's address there
(`?console=<host>:<port>`), empty on a real host.

## The venue

The page knows only what its server fills in. `npm run receipt` (`scripts/receipt/link-page.ts`)
fills it for the code's venue (its first digit) from `src/venue/looks.ts`:

- `venue-look`: the ground, its top colour and the ink, as JSON; and `theme-color`.
- `course-picker`: `false` takes the course step out.
- the picture of the balls: `intro-pick-par.webp` becomes the venue's own.
- the `venue-type` style: the venue's font faces, and the size, line height and tracking of each part
  (`scripts/receipt/link-type.ts`).

On a real host nothing is filled in, so the static page is PAR's: four steps, with PAR's balls, ground
and ink, copied by hand from `looks.ts`, and its type from `link-type.ts` (when they change, change
the page too; a test compares the type). Its ground is then
the one the app last showed (`page.ground` in localStorage), if any. A build for another venue has to
fill in the same four things.

## Measurements

Ours, in points, tuned at 375 × 628 (the 13 mini in Safari with its bars showing).

- **Type:** the venue's own (Type, below). White; the line under the title is white at 0.78, so the
  order is title, steps, line. The button label is the venue's ink.
- **Header:** centred. Title and line are 8 apart and read as one.
- **Steps:** a 52 square picture, 28, then the words, centred on each other, at least 56 high. Every step
  has two lines at every venue and width: the break is a `<br>` and the words don't wrap. The longest line
  ("Order drinks, brought", 21 signs) is 192 wide; 239 fit at 375 and 224 at 360. The list is as wide as
  its widest step and centred on the page, with 8 left of the pictures for what they overhang there.
- **Button:** the size of the app's main button: 56 high, 24 from the sides, at most 382 wide, with
  iOS's smoothed corners. No shadow. It is 16 above the safe area, as in the app, and never less than 24
  above the page's bottom edge.
- **Free height:** at least 24 above the title, and 16 between the steps and above and under the list.
  What is left goes 28 parts above the title, 48 above the list, 60 to the gaps between the steps (until
  the list is 320 high, 256 with three steps) and 64 under the list (the spacing of the refinement Even;
  owner, 29 Dec).

| At 375 × 628 | Above the title | Above the list | Between steps | Under the list |
| --- | --- | --- | --- | --- |
| Four steps (PAR) | 46 | 53 | 31 | 65 |
| Three steps | 58 | 74 | 44 | 94 |

The pictures are small pieces of our own app (owner, 28 Dec: the reference's shapes showed its features,
not ours), in a 52 square that they may overhang by about 10. All are lit from the top left:

- **Course** (Pick your course): the islands as the picker shows them, the chosen one 49 × 53.5, 5
  right of the middle of the square, the other at 0.46 and 60% beside it. No dots (owner, 28 Dec). `public/intro-fern.webp` and `intro-slate.webp`
  are 3× copies of `assets/courses/`, a little brighter and sharper.
- **Balls** (Pick your ball): three balls with the venue's mark in Blue, Purple and Orange, the picked one
  41 in front, the others 25.5 behind it, 22 to both sides, at 84% brightness. No name. Each has a
  small, close shadow, 2 down and 4 soft, like the island's; it also parts the front ball from the other two.
- **Putt** (the round): one score flipper with one number (owner, 29 Dec). A charcoal card, 42 × 43 with
  corners of 7, on two steel rings, with the edges of two more cards under it. The number is white, in the
  venue's display face at 0.94 of the title's size, centred on its cap height a little under the card's
  middle, to clear the rings (`text-box`; Safari before 18.2 centres the line, moved by the title's drop).
  A thin light edge, brightest at the top, keeps the card clear of dark grounds. Under the pile lies a small,
  close shadow, 2 down and 4 soft, in the ground's own dark end; it is a layer of its own that stays still
  while the card turns. All CSS, no image.
- **Drinks** (Order): the Coca-Cola bottle, 24 wide, standing in the app's cup (`intro-cola.webp`,
  `intro-cup.webp`; owner, 28 Dec: better than a drink without a brand).

The print is part of the balls, not laid over them (owner, 28 Dec: it was too clear that the logo
was not on the ball). `npm run intro:balls` renders them with the app's own ball shader, so the
print wraps round the ball, follows the dimples and takes the light: `public/intro-pick-<venue>.webp`,
the three balls, each turned a little its own way. Run it again when the ball or a venue's mark changes; a
new venue needs a line in the script.

A visit loads about 35 KB of pictures.

## Type

Each part is set in the role the app gives such text: the title in the display face, the line and the
steps in body, the button in label. PAR's sizes set the measure; the others are sized to look as big
beside it, between the same x-height and the same line width.

| | Title | Line | Steps | Button |
| --- | --- | --- | --- | --- |
| PAR, CYNC | Unbounded SemiBold 32, tracking -0.016 em | Lexend Regular 16 | Lexend Medium 18 | Unbounded Regular 18 |
| Sand Valley | DM Serif Display 40.5 | Hanken Grotesk Regular 17 | Hanken Grotesk SemiBold 19 | Rubik Medium 20.5 |
| Tap Ins | New Kansas SemiBold 36.5, tracking 0.035 em | Area Bold 15.5 | Area Extrabold 17.5 | Area Extrabold 20, tracking 0.025 em |
| Tap Ins, no licensed files | Fraunces SemiBold 36.5, tracking 0.035 em | Hanken Grotesk Bold 17 | Hanken Grotesk ExtraBold 19 | Hanken Grotesk ExtraBold 21.5, tracking 0.025 em |

Line heights are the same at every venue (36, 22, 25, 22), so the rows never move. New Kansas sits high
in its line and DM Serif Display low, so their titles are 1.5 lower and 3 higher. Area's trial has no comma, ’ or +: Hanken
Grotesk ExtraBold draws them.

The page loads only its venue's faces, all from its own server. The open ones are Latin subsets in
`public/fonts/` (`python -m fontTools.subset` of the `@expo-google-fonts` file with the Google Fonts
Latin range, `--layout-features='*' --flavor=woff2`; needs `brotli`). The licensed ones are never
committed: `npm run receipt` serves them from `assets/fonts/licensed/` when all of them are there (OPEN:
Licensed fonts in EAS builds). Without its fonts the page uses the system's, at the same sizes, and
still fits.

## Room

Three steps and four fit 375 × 600, 360 × 640 and 320 × 568 without scrolling. On a much shorter
screen the page scrolls.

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
| Course | 2420 | 800 ms | one swipe of the picker: Slate comes to the middle, Fern steps aside |
| Button | 2840 | 700 ms | up 110 with a fade, a spring (response 0.38, damping 0.72) that goes 4 past |
| Balls | 3520 | 700 ms | from a row of three equal balls the middle one comes forward; the other two stay and dim a little |
| Putt | 4620 | 1200 ms | the card with the 3 comes down over the 2 (below) |
| Drinks | 6120 | 800 ms | the bottle rises 37 out of the cup and settles, about 1 past |

The card with the 3 starts edge-on at the top edge of the pile, where nothing of it shows, and comes down over
the 2 in one movement that only slows to its rest (`cubic-bezier(0.32, 0, 0.5, 1)`): about 1.5 a frame at its
fastest, the pace of the course's swipe. Nothing fades, goes back or passes the end, and nothing shows above
the pile but the rings; weak perspective (1000) makes the near edge at most 1 wider to each side. The 2 goes
gently into the card's shade (black, to 0.4) as it is covered. Only `transform` moves, and the shade's
`opacity`. The card has its own `perspective()`, so nothing needs `preserve-3d`; it waits at 91 degrees with
its back hidden. The easings are plain curves: Safari takes an element with a stepped or `linear()` easing off
the compositor.

**Being picked** (29 Dec): `npm run receipt` shows a pill at the right edge with two takes of the flip, a switch
for the shadows under the card and the balls, and a replay (`scripts/receipt/link-variants/`; delete it with
its two lines in `server.mjs` once picked). 1 is the page's own. 2 is the other way round: the card with the 2
folds up to the top edge in 900 ms, fastest as it goes out of sight, and the 3 lies under it.

The owner keeps the button's bounce. The stutter seen on 29 Dec was Low Power Mode, in which Safari runs
this easing at 30 frames a second; don't "fix" it again.

With three steps the button comes 700 ms earlier, and what follows the course 1100 ms earlier still. It
all plays once: the recording shows no repeat in the 1.6 s before the button is tapped. A press dims the
button's label to 0.47. Reduce Motion: everything is there at once, nothing moves, the
number on 3.
