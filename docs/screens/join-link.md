# Receipt link page

The intro everyone sees after scanning the receipt's QR: a standalone static page,
`public/join-link.html`, that the host serves for `/j/<code>` (OPEN: Web host for receipt links).
It loads none of the app. DECISIONS › The playthrough on the iPhone 13 mini has the why (and The
receipt link page without the app, why it is static).

**The design is not picked yet.** Three designs wait for the owner; the measurements come here after
the pick. See The three designs.

## What it shows

The venue's mark, "How it works", the steps, each with a small picture, and one white Start playing
button:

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
- the `#mark` symbol, which the header and the pictures draw.

On a real host nothing is filled in, so the static page is PAR's: four steps, with PAR's ground, ink
and mark, copied by hand from `looks.ts` (when they change, change the page too). Its ground is then
the one the app last showed (`page.ground` in localStorage), if any. A build for another venue has to
fill in the same three things.

Type: Unbounded 700 and Lexend 600, PAR's, at every venue, from Latin subsets in `public/fonts/`
(`python -m fontTools.subset` of the `@expo-google-fonts` files with the Google Fonts Latin range,
`--flavor=woff2`; needs `brotli`).

## Room

With four steps it fits 375 × 628 without scrolling: the iPhone 13 mini in Safari with its bars
showing. On a shorter screen the page scrolls. Wider than a phone, the content stays 400 wide.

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

CSS only: the content and the buttons fade in together, 260 ms, ease-out (`motion.out`'s curve).
Nothing else moves; no press scale. Reduce Motion: no fade.

## The three designs

`npm run receipt` puts a black 1 2 3 switcher in the page's top right corner; the choice is in the
URL (`/j/<code>?design=2`). A real host shows design 1 and no switcher.

1. **List:** the Runbuds reference. Centred title, a picture on the left of each line.
2. **The hole:** one picture instead of four. A lane runs down the right side, from the courses to the
   ball, its strokes and the cup, with each step beside its spot.
3. **Sentences:** no picture column. The steps are large centred sentences with the pictures between
   the words.

A design is one `<style id="design">` and one `<main>`. Design 1's are in `public/join-link.html`; the
others are in `scripts/receipt/link-designs/`. After the pick: copy the winner's two blocks into
`join-link.html`, delete that folder and its two uses in `scripts/receipt/server.mjs`.
