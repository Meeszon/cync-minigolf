# Receipt link page

What a guest sees after scanning the receipt's QR on an iPhone or iPad: a standalone static page,
`public/join-link.html`, that the host serves for `/j/<code>` (OPEN: Web host for receipt links).
It loads none of the app. DECISIONS › The receipt link page without the app has the why; the look
is the owner's design (DECISIONS › The receipt link page: the owner's design).

**Two places:** the static page carries PAR's ground, ink and mark, copied by hand from the app
(`venue/looks.ts`), its arrow from Lucide's `arrow-up-right` at the app's icon stroke. Its three
strings live only in the page (English). When PAR's look or mark changes, change the page too, and
compare it at 375×812. The page `npm run receipt` serves is not copied by hand: it fills in the
code's venue (its first digit) from `src/venue/looks.ts`, the plain data module the venues import:
the `venue-look` meta (the ground, its top colour and the ink, as JSON), `theme-color`, and the
tile's mark. A code with no venue gets the static page.

## The two paths

- **An iPhone, iPad or iPod** user agent, or a Mac one with touch (iPadOS reports a Mac): the page.
- **Anything else**, or a link without a 4-digit code: the page replaces itself at once, before it
  draws or loads a font, with the web app's `/join/<code>` (`/` without a code), which goes
  straight to Join typing the code in (`use-join-link-route`, as `/j/<code>` in the app).

## Layout

The `venue-look` meta's ground when it is filled; otherwise the ground the app last showed
(`page.ground` in localStorage, with the course's ink; PAR Fern before the first visit), as
`public/index.html` paints it. No header. Measurements at 390 wide:

1. **App icon**, centred: a 148 tile (radius 34) on the ground's own gradient (its top 55%,
   brightened 13%, a 10% shade to the right), a 1 px top highlight (white 22%) and a soft shadow
   (0 5 16, black 24%); the venue's mark in white in its centre, 68.16 high when it is wide
   (wider than 1.2 × its height; PAR's is 94 × 68.16), else 85.2 (the venue badge's 16 to 20). Around it a 180 ring (radius
   44, 1 px, white 9%), 16 out from the tile.
2. **"Round 2478"** (the link's code), 22 below the ring: Unbounded 700, 32/40, tracking −0.035 em.
3. Empty ground.
4. **Start playing**: a white pill, 24 in from each side, 60 high, shadow 0 8 22 black 24%; the
   label Unbounded 700 16 in the course's ink, then the arrow (20, stroke 2) 11 after it. A link to
   the App Clip.
5. **Continue in browser**, 14 below, 44 high: Lexend 600 13.5, white 60%. A link to
   `/join/<code>`.

The buttons sit 52 above the screen's bottom (or the safe area + 18, if larger). The icon and the
title are one group, centred between the top inset (at least 17, or the safe area) and Start
playing, lifted by 12.2% of that room. Bigger screens keep the sizes; the room grows.

Type: Unbounded 700 and Lexend 600, PAR's, from Latin subsets in `public/fonts/`
(`python -m fontTools.subset` of the `@expo-google-fonts` files with the Google Fonts Latin range,
`--flavor=woff2`; needs `brotli`). A per-venue build swaps the mark, fonts and default colours.

## Start playing's link

The page's `app-clip-url` meta with `{code}` replaced (OPEN: App Clip link from the landing page);
empty, the page's own link. `npm run receipt` fills it with Expo Go on Metro
(`exp://<host>:<port>/--/j/{code}`) and the `web-app` meta with the web app on Metro, so Continue in
browser opens it there. The `link-query` meta is added to both links; the receipt server puts the
laptop console's address there (`?console=<host>:<port>`), empty on a real host.

## Motion

CSS only: the icon, title and buttons fade in together, 260 ms, ease-out (`motion.out`'s curve).
Nothing else moves; no press scale. Reduce Motion: no fade.
