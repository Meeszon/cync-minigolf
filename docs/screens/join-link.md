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

"How it works", "Setup takes 1-2 min", the steps, each with a picture, and one white Start playing
button. The venue's mark is printed on the balls in the second picture:

1. Choose the course you want to play (only at a venue with a course picker: PAR)
2. Match names to balls
3. Just putt, we count your strokes
4. Order drinks as you play

The words live only in the page (English). The page's title is "Round <code>".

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
- the pictures: `intro-pick-par.webp` and `intro-count-par.webp` become the venue's own.
- the `venue-type` style: the venue's font faces, and the size, line height and tracking of each part
  (`scripts/receipt/link-type.ts`).

On a real host nothing is filled in, so the static page is PAR's: four steps, with PAR's balls, ground
and ink, copied by hand from `looks.ts`, and its type from `link-type.ts` (when they change, change
the page too; a test compares the type). Its ground is then
the one the app last showed (`page.ground` in localStorage), if any. A build for another venue has to
fill in the same four things.

## Measurements

Ours, in points, tuned at 375 × 628 (the 13 mini in Safari with its bars showing).

- **Type:** the venue's own (Type, below). White; the line is the app's secondary white (0.85), so the
  order is title, steps, line. The button label is the venue's ink.
- **Header:** centred. Title and line are 8 apart and read as one.
- **Steps:** a 52 square picture, 32, then the words, centred on each other. Every step has two lines at
  every venue and width: the break is a `<br>` and the words don't wrap. The list is as wide as its
  widest step and centred on the page, with 12 left of the pictures for what they overhang there.
- **Button:** the size of the app's main button: 56 high, 24 from the sides, at most 382 wide, with
  iOS's smoothed corners. No shadow. It is 16 above the safe area, as in the app, and never less than 24
  above the page's bottom edge.
- **Free height:** at least 24 above the title and between the steps, and 16 above and under the list.
  What is left goes 8 parts above the title, 30 to the gaps between the steps (until the list is 340
  high) and 70 each above and under the list. So three steps get wider gaps than four.

| At 375 × 628 | Above the title | Between steps | Above and under the list |
| --- | --- | --- | --- |
| Four steps (PAR) | 30 | 32 | 74 |
| Three steps | 33 | 43 | 103 |

The pictures are small pieces of our own app (owner, 28 Dec: the reference's shapes showed its features,
not ours), in a 52 square that they may overhang by about 10. All are lit from the top left:

- **Course** (Pick your course): the islands as the picker shows them, the chosen one 49 × 53.5 in
  the middle of the square, the other at 0.42 and 60% beside it. No dots (owner, 28 Dec). `public/intro-fern.webp` and `intro-slate.webp`
  are 3× copies of `assets/courses/`, a little brighter and sharper.
- **Balls** (Pick your ball): three balls with the venue's mark in Blue, Purple and Orange, the picked one
  38 in front, the others 25.5 behind it on both sides at 84% brightness. No name.
- **Putt** (the round): a putter, its head 47 wide, with the stroke count on a number wheel where the insert
  of its face is. No ball and no cup: every picture has its own things (owner, 28 Dec).
- **Drinks** (Order): the Coca-Cola bottle, 24 wide, standing in the app's cup (`intro-cola.webp`,
  `intro-cup.webp`; owner, 28 Dec: better than a drink without a brand).

The print is part of the balls, not laid over them (owner, 28 Dec: it was too clear that the logo and
number were not on the ball). `npm run intro:balls` renders them with the app's own ball shader, so the
print wraps round the ball, follows the dimples and takes the light: `public/intro-pick-<venue>.webp`,
the three balls, each turned a little its own way. Run it again when the ball or a venue's mark changes; a
new venue needs a line in the script.

`npm run intro:putter` (about a minute) renders the putter as a 3D shape, drawn for this page:

- `intro-putter.webp`: the putter with an empty wheel, the same at every venue.
- `intro-count-<venue>.webp`: 15 frames of the wheel turning from 2 to 3, in the shape of the window, so the
  number lies in the head and takes its light. The page's `count` keyframes have the same steps, and
  `.count` the place the script prints. The digits are in the typeface the app prints on balls there; Tap Ins'
  in Fraunces, New Kansas' open stand-in. A new venue needs a line here too.

A visit loads about 47 KB of pictures.

## Type

Each part is set in the role the app gives such text: the title in the display face, the line and the
steps in body, the button in label. PAR's sizes set the measure; the others are sized to look as big
beside it, between the same x-height and the same line width.

| | Title | Line | Steps | Button |
| --- | --- | --- | --- | --- |
| PAR, CYNC | Unbounded SemiBold 30, tracking -0.016 em | Lexend Regular 17 | Lexend Medium 19 | Unbounded Regular 18 |
| Sand Valley | DM Serif Display 38 | Hanken Grotesk Regular 18 | Hanken Grotesk SemiBold 20 | Rubik Medium 20.5 |
| Tap Ins | New Kansas SemiBold 34, tracking 0.035 em | Area Bold 16.5 | Area Extrabold 18.5 | Area Extrabold 20, tracking 0.025 em |
| Tap Ins, no licensed files | Fraunces SemiBold 34, tracking 0.035 em | Hanken Grotesk Bold 18 | Hanken Grotesk ExtraBold 20 | Hanken Grotesk ExtraBold 21.5, tracking 0.025 em |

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
| Putt | 4620 | 1100 ms | one short stroke, back and through; as the putter comes through, at 600, the count rolls up from 2 to 3 |
| Drinks | 6120 | 800 ms | the bottle rises 37 out of the cup and settles, about 1 past |

With three steps the button comes 700 ms earlier, and what follows the course 1100 ms earlier still. It
all plays once: the recording shows no repeat in the 1.6 s before the button is tapped. A press dims the
button's label to 0.47. Reduce Motion: everything is there at once, nothing moves.
