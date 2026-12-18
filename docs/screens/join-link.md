# Receipt link page

What a guest sees after scanning the receipt's QR on an iPhone or iPad, in the browser:
`/j/<code>` in the web app (`screens/join/join-link-screen.tsx`). DECISIONS › The receipt link
page has the why.

## The two paths

- **Web on an iPhone or iPad** (`isAppleTouch`: an iPhone, iPad or iPod user agent, or a Mac one
  with touch, as iPadOS reports): this page, unless the phone is already in this round.
- **Anything else** (Android and desktop browsers, Expo Go, the App Clip, the iOS app): no page;
  straight to Join, which types the code in (`openJoinLink`), as a scanned code does.

## Layout

Join's look on the venue's ground. The header is Join's: the venue badge, "Join a round", and a ?
that opens the page's help (`help.joinLink`). Under it one group, centred between the header and
the screen's bottom inset and lifted by 8% of that room (`JOIN_LINK_LAYOUT.opticalLift`):

1. The four code boxes (`CodeBoxes`), the code typing itself in.
2. The line, 24 below: "Open your round in the App Clip, or go on right here."
3. Open round (`PrimaryButton` with `href`), 32 below the line: opens the App Clip.
4. Continue in browser (`TextButton`, 44 high, 8 below; as Results' Full scorecard): to Join
   with the code typed in.

## Open round's link

`EXPO_PUBLIC_APP_CLIP_URL` with `{code}` replaced; in development without it, Expo Go on Metro
(`exp://<host>:<port>/--/j/<code>`); otherwise the page's own link (OPEN: App Clip link from the
landing page).

## Motion

The digits type in one by one from 280 ms, 110 ms apart (`JOIN_LINK_MOTION`). 120 ms after the
last, the line and the button rise in together and the text button 60 ms later: opacity and 8 pt
up, `motion.arrival` (450 ms, its ease-out). Reduce Motion: the code is there at once and the
rest fades in (`reducedFade`), no travel. No haptics.
