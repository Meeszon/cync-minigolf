# Open questions

Every point where the design or the rules are still open, or something is missing. One entry each: what is open, what the app does now, and who decides. Code that rests on an assumption is marked `// OPEN:` with the entry's name. When one is decided, move the decision to `DECISIONS.md` (or the screen's spec) and delete the entry and its markers.

Who decides: **designer** (the design canvas; the owner is also the designer), **venue** (the venue's owners), **backend** (whoever builds the real round service), **owner** (the project's owner at OWOW), **phone check** (the owner, on the iPhone 13 mini).

## Rules and the event contract

- **Tee sensor on every turn** (backend): the turn rule needs `ballAtTee` for every ball at every turn, not only the first on a hole. Built: a ball is in play from its `ballAtTee` on the current hole, or from its first stroke when the tee missed it (DECISIONS: A turn starts on the tee), with the stroke fallback.
- **The real round service** (backend): a multi-phone relay that implements the `RoundService` contract, then the real sensors. Built: the simulator, behind `src/backend/`.
- **Event order and duplicates** (backend): every event has a `seq`, its place in the round's log; the app orders by it and ignores a repeated `seq`. Confirm the backend can give that.
- **Desk ends the round with balls out** (backend): `roundEnded` means "the balls are in" or "the desk closed the round by hand", and both send Return balls on to Join. If the desk can close a round with balls still out, the contract must tell the two apart.
- **Next round before the round is over** (owner, backend): issue #22 lets any phone ask for a day pass's next round while the balls are out, and says nothing about the round still being played. Built: the fake opens it at any point of a day-pass round; the screens (#23) offer it only on Return balls.
- **Coupon prize** (venue, then backend): the walkthrough draws a free drink (65%) or snack (35%) per phone. Built: always the free drink (GLOSSARY). A prize must be the same on every phone, so more than one means the round's data says which.

## Venues, brand and licences

- **Area font licence** (owner): the Area files are a Blaze Type trial (trials and presentations only). Buy a licence that covers app embedding before any store release.
- **Area trial glyphs** (owner, with the licence): the trial has 87 glyphs and lacks `$`, the comma, `’`, `–` and `×`; iOS draws those in a system font until the licensed files are in.
- **New Kansas licence** (owner): confirm it allows embedding in an app.
- **Tap Ins logo** (venue): no clean source file; the artwork is traced from the App walkthrough.
- **Sand Valley logo** (venue): the mark is the SV monogram of the site's own logo (`SandValley_Logo_Registered.svg`) in one colour, without the ® marks. Confirm the venue allows that use on balls and in the app, or get an official one-colour mark.
- **Features per venue** (venue): Order, the coupon and Stats are on for every venue. Does any venue go without one?
- **Venue sheet words** (venue): the sheet behind the header's mark will hold a line about each venue and its website, drafted by us. Each venue confirms its own.
- **Venue app names** (venue): assumed "CYNC Minigolf", "PAR Minigolf", "Tap Ins at the Greenhouse" (the walkthrough's share text) and "Sand Valley". Confirm for the store listings.
- **Stroke cap per venue** (venue, backend): 15 for every venue for now; each venue should set its own in its dashboard, and the round's data would carry it.

## Builds, release and tests

- **Licensed fonts in EAS builds** (owner): the fonts are gitignored, so cloud builds won't get them (and Tap Ins' ball numbers fall back to Fraunces). Solve before the first EAS build: an `.easignore`, or the files kept somewhere private. The receipt link page needs them too: a real host for Tap Ins has to serve New Kansas SemiBold and Area Bold and Extrabold at `/fonts/licensed/` (`scripts/receipt/link-type.ts`), under a licence that allows web use; without them the page takes Fraunces and Hanken Grotesk.
- **App Clip link from the landing page** (owner, with the Apple account): the receipt link page's Start playing needs the App Clip's invocation link, written into the `app-clip-url` meta of `public/join-link.html` (`{code}` for the round code; a per-venue build may fill it later). It can't be the page's own `/j/<code>` address: the first tap would reload the page, which then forgets that the next tap goes to the web app. Until then it is empty and Start playing goes to the web app on iPhone too. Check on a device that closing the App Clip's card leaves the guest on the page.
- **One app per venue** (owner): before the first store release, an EAS build profile per venue with its own name, bundle id, icon and splash screen, and the venue fixed.
- **Apple Developer account** (owner): needed for TestFlight. Is there one (personal or OWOW)?
- **Web host for receipt links** (owner, backend): pick the host. It needs two rewrites (status 200, not redirects), in this order: `/j/*` → `/join-link.html` (the receipt link page), then every other path that is not a file → `/index.html` (the web app is one page, `output: single`; `/join/<code>` is one of these). Netlify `_redirects`: `/j/*  /join-link.html  200` and `/*  /index.html  200`. Vercel `vercel.json`: `{ "rewrites": [{ "source": "/j/:code", "destination": "/join-link.html" }, { "source": "/(.*)", "destination": "/index.html" }] }` (both hosts serve a file that exists before any rewrite). `expo serve` has no rewrites (a link would show Not Found); the web end-to-end fixture applies the same two.
- **Maestro in CI** (owner): `.maestro/full-round.yaml` plays a whole round, but has never been run and no CI runs it. It needs an installable iOS simulator build (Maestro's iOS driver runs only on macOS) with `EXPO_PUBLIC_SIM_SPEED=20`, and a bundle id in `app.json`. Options: (1) EAS Workflows: an EAS simulator build plus its built-in Maestro job (needs `eas.json`, an EAS project and the fonts solved); (2) GitHub Actions on a macOS runner: `expo prebuild` + `xcodebuild` for the simulator, install Maestro, `maestro test .maestro` (macOS minutes cost 10× on private repos); (3) Maestro Cloud with an uploaded build (paid). Expo Go in CI is not worth it (Metro, Expo Go install, first-run screens).

## Join a round, Pick your ball, Your name, Your group

- **Rude names** (venue, backend): names show on the venue's leaderboards for every guest. The app checks only their characters and length. Who filters or removes a rude one?
- **Join's header while typing** (designer): not designed. Built: the top left is a chevron back (owner, 7 Dec), fading in while typing; Help stays top right in both states (owner, 8 Dec). Confirm.
- **QR contents** (designer of the receipt, backend): not decided. The app takes the last run of exactly 4 digits in the QR, so a bare code and a link with the code both work.
- **A round that is over or full, on Join** (backend, owner): `join` answers only `joined`, `wrongCode` or `unreachable`, so an old receipt's code reads "That code doesn't match a round. Check your receipt." Once the backend can say the round has ended, Join should say so ("This round is over. Ask at the front desk.").
- **Waiting on a slow connection** (designer, with the real backend): the fakes answer at once, so nothing shows a wait. Built: Join holds the typed code still while it is checked; Pick your ball and Your name hold still while a ball is claimed or a name saved, and Back does nothing until the answer; Stats shows only its header and nav while its history loads, also after Try again. Proposed: after about 500 ms a busy look on the button or boxes and a quiet loading state on Stats.

## Round not started

- **Instruction video** (designer: supply the file): the sheet's clip (a hand placing a ball in the white circle, 1.3×, looping) is only on the canvas. A labelled stand-in holds its place; playing it needs the file and expo-video.

## Scores

- **9-hole courses on Scores** (phone check): the taller 9-hole rows are built but have not been seen on the phone yet. The simulator now has a made-up 9-hole course: pick 9 next to the balls on the dev strip's Join (or in the dev panel's Round section), then New round or → Round.

## Fix a score

- **Fix a score, live ball before its tee** (backend): a fix on the hole being played counts only once a sensor has seen the ball there. If the tee sensor missed the live ball and it has no strokes yet, a + is ignored (the count goes back).

## Hole in one

- **Coupon without Order** (venue, designer): a venue with the coupon but no Order has nowhere to use it. Built: the moment still plays and the ticket drops towards the nav's centre, with no dot. Does such a venue exist (Features per venue)? If so, how is the coupon used?

## Order

- **Menu photos** (designer): five photos are in (Coca-Cola, Lemonade, Iced tea, Water, Beer, in `assets/order/`), shown as the board shows its bottles. Until real photos come, the other 12 items borrow one of the five bottles as a stand-in (each item's picture key in the fake menu, `src/order/fake-order-service.ts`; `screens/order/item-picture.tsx` shows a key). Photos per venue?
- **Menu per venue** (venue, backend): one made-up menu with prices for every venue, from the fake's `OrderService.menu()`. The real menu and prices come from the venue's till.
- **Sales tax** (venue): 8% for every venue (`salesTaxPercent`), on the subtotal minus the coupon. Each venue's real rate?
- **Table code contents** (backend): what the QR on a table holds is a guess: a bare number, or a link with `table=12` or `/table/12` (`order/table-code.ts`). For the phone's own camera to open Order with the table set, it must be a link to `/order?table=12`; a bare number or `/table/12` only works in the app's scanner.
- **Table icon** (designer): the design has none; ours is a plain drawn table.
- **Payments** (backend): a fake checkout. Real card holding, declines and receipts by email need a payment provider and an EAS dev build. Only a card's brand, last four and expiry are kept on the phone; what is typed goes only to `OrderService.addCard`, the provider's seam.
- **Delivery** (backend): an order counts as delivered after 9 s in the fake bar, one more hole played, or 90 min. The real bar should say so.
- **Coupon after the round** (backend): a coupon left unused stays on the phone for the visit and is redeemed by its lasting id (`RoundService.redeemCoupon(ids)`), the round's `id` and the holing's `seq`, since join codes come back. Built for the fake: the simulator gives every round its own `id` and keeps earlier rounds' coupons (redeemed or not) until Reset, so one stays valid after its round and across rounds on the same code. The real backend must give rounds a lasting id and redeem coupons from rounds that have ended.

## Results

- **Leaderboard labels** (phone check): two flags' labels are kept apart by an estimated text width (Lexend 600 13 per character), not a measured one. Check that long labels ("You · #1,284") never touch.

## Share

- **Share card date** (backend): the cards show the day Share is opened ("Tue, Dec 8"); the round carries no date. Should the round service give the round's date?
- **Text with the share image** (phone check): Totals and With photo send the image and the share text, Every hole the image alone (the walkthrough's chat). Some apps keep only one of the two from the iOS share sheet; check WhatsApp and Messages.
- **Camera permission text** (owner): the camera now also takes the scorecard photo, so iOS's camera prompt reads "Scan the QR code on your receipt to join your round, or take a photo for your scorecard." (`app.json`, needs a dev build to show). Confirm the words.
- **Share icons** (owner): the download and swap icons live in `screens/share/share-icons.tsx` until they are added to the shared `Icon` set; Save to Photos is its own button for the same reason.

## Stats

- **Stats data** (backend): no venue history exists. Built: rounds generated per venue and day, seeded by date (`src/stats/fake-stats-service.ts`, behind `StatsService`), plus this phone's own finished rounds kept on the phone. The backend decides where the venue's finished rounds come from, how far back, and whether a player's round counts once per player or once per round.
- **Your round counted twice in Stats** (backend): the venue's history and this phone's rounds are joined without taking out duplicates (`stats-view.ts`). The generated history never holds this phone's round; a real one will, and your group would then show twice and the totals be too high. Agree on the round's id in the history, then drop the venue's copy of a round this phone also has.

## Later features

- **Switching balls** (designer): a player moving to another ball after the round has started. Not designed; for now a ball is only let go of before going on from Your name.
