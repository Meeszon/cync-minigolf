# Receipt link page

What a guest sees after scanning the receipt's QR on an iPhone or iPad: a standalone static page,
`public/join-link.html`, that the host serves for `/j/<code>` (OPEN: Web host for receipt links).
It loads none of the app. DECISIONS › The receipt link page without the app has the why.

**Two places:** the page copies Join's look by hand from the app's theme (`theme/layout.ts`,
`theme/colors.ts`, `theme/typography.ts`, `theme/motion.ts`), `CodeBoxes`, `ScreenHeader`,
`VenueBadge`, `PrimaryButton` and `TextButton`, and its words from the copy catalogue. When Join's
look, PAR's mark or those words change, change the page too, and compare the two at 375×812.

## The two paths

- **An iPhone, iPad or iPod** user agent, or a Mac one with touch (iPadOS reports a Mac): the page.
- **Anything else**, or a link without a 4-digit code: the page replaces itself at once, before it
  draws or loads a font, with the web app's `/join/<code>` (`/` without a code), which goes
  straight to Join typing the code in (`use-join-link-route`, as `/j/<code>` in the app).

## Layout

Join's look on the ground the app last showed (`page.ground` in localStorage, with the course's ink
and button colours; PAR Fern before the first visit), as `public/index.html` paints it. The header
is Join's: PAR's mark in the venue badge and "Join a round"; no ? (Join's help sheet is app
machinery). Under it one group, centred between the header and the screen's bottom inset and lifted
by 8% of that room:

1. The four code boxes (64 × 76, 14 apart, radius 20), the code typing itself in.
2. The line, 24 below, 16 in from the screen inset: "Open your round in the App Clip, or go on
   right here."
3. Open round, 32 below the line: Join's white pill (56 high) as a link to the App Clip.
4. Continue in browser, 44 high, 8 below, in the `TextButton` look: a link to `/join/<code>`.

Insets are the app's: at least 17 at the top and 16 at the bottom, or the safe area. Type: Unbounded
400 (header, digits, buttons) and Lexend 400 (the line), PAR's, from Latin subsets in
`public/fonts/` (`fontTools.subset` of the `@expo-google-fonts` files, `--flavor=woff2`). A
per-venue build swaps the mark, fonts and default colours.

## Open round's link

The page's `app-clip-url` meta with `{code}` replaced (OPEN: App Clip link from the landing page);
empty, the page's own link. `npm run receipt` fills it with Expo Go on Metro
(`exp://<host>:<port>/--/j/{code}`) and the `web-app` meta with the web app on Metro, so Continue in
browser opens it there.

## Motion

CSS only. The digits type in one by one from 280 ms, 110 ms apart, the ring on the box being typed
(150 ms fades). At 840 ms the line and the button rise in together and the text button 60 ms
later: opacity and 8 px up, 450 ms, `motion.arrival`'s ease-out. A press scales a button to 0.97.
Reduce Motion: the code is there at once and the rest fades in (200 ms), no travel, no press scale.
