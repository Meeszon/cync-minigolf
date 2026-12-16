# Open questions

Every point where the design or the rules are still open, or something is missing. One entry each: what is open, what the app does now, and who decides. Code that rests on an assumption is marked `// OPEN:` with the entry's name. When one is decided, move the decision to `DECISIONS.md` (or the screen's spec) and delete the entry and its markers.

Who decides: **designer** (the design canvas), **venue** (the venue's owners), **backend** (whoever builds the real round service), **owner** (the project's owner at OWOW), **phone check** (the owner, on the iPhone 13 mini).

## Rules and the event contract

- **Cap reached** (designer; the cap is the venue's): a ball at the cap (9) counts as finished on the hole and the turn moves on; strokes past 9 are not counted and a fix is held to 9. The rule is assumed (CONTEXT) and nothing on screen shows the cap.
- **Tee sensor on every turn** (backend): the turn rule needs `ballAtTee` for every ball at every turn, not only the first on a hole. Built: a ball is in play from its `ballAtTee` on the current hole, or from its first stroke when the tee missed it (DECISIONS: A turn starts on the tee), with the stroke fallback.
- **Event order and duplicates** (backend): every event has a `seq`, its place in the round's log; the app orders by it and ignores a repeated `seq`. Confirm the backend can give that.
- **Desk ends the round with balls out** (backend): `roundEnded` means "the balls are in" or "the desk closed the round by hand", and both send Return balls on to Join. If the desk can close a round with balls still out, the contract must tell the two apart.
- **Coupon prize** (venue, then backend): the walkthrough draws a free drink (65%) or snack (35%) per phone. Built: always the free drink (CONTEXT). A prize must be the same on every phone, so more than one means the round's data says which.

## Venues, brand and licences

- **Area font licence** (owner): the Area files are a Blaze Type trial (trials and presentations only). Buy a licence that covers app embedding before any store release.
- **Area trial glyphs** (owner, with the licence): the trial has 87 glyphs and lacks `$`, the comma, `’`, `–` and `×`; iOS draws those in a system font until the licensed files are in.
- **New Kansas licence** (owner): confirm it allows embedding in an app.
- **Tap Ins logo** (venue): no clean source file; the artwork is traced from the App walkthrough.
- **Clarendon Wide licence** (owner): PGA Frisco's headings are Clarendon Wide (Canada Type), served on pgafrisco.com through Adobe Fonts, whose licence does not cover app embedding. Buy an app licence for Regular and Bold and put `ClarendonWide-Regular.otf` and `ClarendonWide-Bold.otf` in `assets/fonts/licensed/clarendon-wide/`; until then iOS shows Besley, and with only the Regular file its headings and numbers stay Regular (the Bold's metrics are assumed as the Regular's) (the metrics in `font-metrics.ts` were read from a Fontspring demo file; the test checks them once the licensed file is there). Fontspring's demo has only ASCII, so it can't stand in for the app (`·`, `×`, `–`, `’`, `•`, `…` and `€` are missing); the Adobe kit has them.
- **Adobe Fonts kit domains** (owner): the web app's Clarendon Wide comes from kit `brn0qko`, which serves only the domains listed in its Adobe Fonts project. It loads on `localhost` now; add the production web domain before launch, or the web app shows Besley.
- **PGA Frisco logo** (venue): the mark is the site's own logo (`favicon/logo.svg`) in one colour: its ink lines, flag and wordmark, without the straw fills. Confirm the venue allows that one-colour use on balls and in the app, or get an official one-colour mark.
- **Features per venue** (venue): Order, the coupon and Stats are on for every venue. Does any venue go without one?
- **Venue app names** (venue): assumed "CYNC Minigolf", "PAR Minigolf", "Tap Ins at the Greenhouse" (the walkthrough's share text) and "PGA Frisco" (the site's web app name). Confirm for the store listings.

- **Switching course mid-round** (owner): the tee decides the course and nothing is locked (DECISIONS, 14 Dec). Built: each course keeps its own card. A switch before any score just changes course. A switch mid-round (the group walks from Fern 5 over to Slate) starts Slate's card where its balls land (usually hole 1); Fern's scores are kept, not counted, and come back if the group returns to Fern (a stray ball on the other tee costs nothing). Results, Share and Stats show the card the round ended on. Recommended: this, as each course's par only means something for its own holes. Alternatives: carry on with the hole numbers on the new course's pars (breaks when they start the other course at hole 1), or merge both cards into one round. Also: a hole in one celebrated on one course is not celebrated again for the same ball and hole number on the other; a round that ended by itself (every ball done) still moves if a ball lands on the other course's tee before `roundEnded`.
- **PAR's ground before a pick** (designer): PAR now plays on Fern's ground everywhere until a course is picked (Join included); the old dark PAR green (#2A4C39) is gone. The courses' sheet tones and cup colours are derived as the other venues' are (sheet = the ground's top × 1.12 and × 0.95; cup edge = the ground's middle a little lighter); confirm.
- **Slate's island shadow** (designer): Slate's cutout has a soft shadow baked in (a dark, semi-transparent pool under the island, the "water" in previews); Fern's has none. Both also get the brief's shared drop shadow. Supply a Fern with the same baked shadow, or a Slate without.

## Builds, release and tests

- **Licensed fonts in EAS builds** (owner): the fonts are gitignored, so cloud builds won't get them (and Tap Ins' ball numbers fall back to Fraunces). Solve before the first EAS build: an `.easignore`, or the files kept somewhere private.
- **Apple Developer account** (owner): needed for TestFlight. Is there one (personal or OWOW)?
- **Maestro in CI** (owner): `.maestro/full-round.yaml` plays a whole round, but has never been run and no CI runs it. It needs an installable iOS simulator build (Maestro's iOS driver runs only on macOS) with `EXPO_PUBLIC_SIM_SPEED=20`, and a bundle id in `app.json`. Options: (1) EAS Workflows: an EAS simulator build plus its built-in Maestro job (needs `eas.json`, an EAS project and the fonts solved); (2) GitHub Actions on a macOS runner: `expo prebuild` + `xcodebuild` for the simulator, install Maestro, `maestro test .maestro` (macOS minutes cost 10× on private repos); (3) Maestro Cloud with an uploaded build (paid). Expo Go in CI is not worth it (Metro, Expo Go install, first-run screens).

## Join a round, Pick your ball, Your name, Your group

- **Spec pages for the onboarding screens** (owner): Join, Pick your ball, Your name and Your group have no page in `docs/screens/`, so their motion lives only as values in the code. Write them (from the walkthrough) or accept the code as their spec. Your name's spin the ball is written up in DECISIONS (Spin the ball) for now.
- **Help copy** (designer/venue): written by us, to confirm. Every ? opens a `HelpSheet` (caps label, a few lines, Got it), except the round's, which opens the instruction video sheet; the words are in the catalogue's `help` section (`src/copy/en.ts`):
  - The words for every screen are in that file; read them there or on the phone.
  - Results' close warning (`screens/results/header/close-results-sheet.tsx`): "Close results?", "You won’t be able to open these results again.", "Next, bring your balls back to the front desk." (while the balls are out), Close results / Stay. The walkthrough's version offers Save my round, which this app does not have (DECISIONS: No Profile, no Save my round).
- **Join's header while typing** (designer): not designed. Built: the top left is a chevron back (owner, 7 Dec), fading in while typing; Help stays top right in both states (owner, 8 Dec). Confirm.
- **Join's camera after typing** (designer): the walkthrough turns the camera back on when you leave typing. Built: it stays off until the window is tapped again, as the owner asked for the camera on arrival.
- **QR contents** (designer of the receipt, backend): not decided. The app takes the last run of exactly 4 digits in the QR, so a bare code and a link with the code both work.

## Round not started

- **Instruction video** (designer: supply the file): the sheet's clip (a hand placing a ball in the white circle, 1.3×, looping) is only on the canvas. A labelled stand-in holds its place; playing it needs the file and expo-video.
- **Not started header** (designer): All screens shows a Minimise chevron and More options; the walkthrough and the In round board show the Your group button and Fix a score (hidden until the round starts). Built as the walkthrough, with the ? (it opens the instruction video) in Fix a score's place until the round is live, so the corner is never empty. Confirm, or pick another button for it.

## In round

- **In round vs par** (designer): a finished player's row shows that hole's vs par (strokes minus par), as the walkthrough. Is it meant to be the round's vs par so far?
- **Hole in one flag on In round** (designer): an aced hole is marked only for VoiceOver ("Hole in one, …"), as the walkthrough. CONTEXT speaks of a flag next to the score. Is a visible flag wanted here or on Scores?

- **Waiting for the ball** (designer): the name of who's up with an empty live spot is not designed. Built (4.14.2) from Round not started's parts: the spot empty with the dashed tee circle (and the dial's gap) back on it, the name with "Place your ball" under it in the subtext style, the highlight on their row; on the tee the ball rolls in, the tee flashes and goes, the line fades out and only the name stays (in-round.md › 6a). The cue under the name is settled (owner, 15 Dec: no caps cue, DECISIONS). Not used: Not started's sentence under the tee (it would sit on the name). Is the rest of that look right?

## Scores

- **Scores on hole 1** (designer): places count only holes everyone has finished, so until hole 1 is settled everyone is "1st" with a filled pill (as drawn). Or should no place show until then?
- **Hole in one on Scores** (designer): shown only as the solid white tile, as the walkthrough; CONTEXT speaks of a flag. Is there meant to be one?
- **Skipped hole on Scores** (designer): a hole left with no strokes is an empty tile, like a hole not reached. Should it look different (a dash) so players know to fix it?
- **9-hole courses on Scores** (phone check): the taller 9-hole rows are built but have not been seen on the phone yet. The simulator now has a made-up 9-hole course: pick 9 next to the balls on the dev strip's Join (or in the dev panel's Round section), then New round or → Round.

## Fix a score

- **Fix a score, the same score fixed on two phones** (designer): a stepper changed here keeps this phone's number when another phone's fix arrives, and closing the hole picker sends it over the other (last fix wins). Fine, or show the other phone's fix?
- **Fix a score, slow or failed sends** (backend, designer): the hole picker closes at once and the counts come from the game once the fixes come back (instant with the simulator). Over a network the old count could show for a moment; a turned-down fix shows a toast and is lost. Keep the picker open until confirmed? Retry?
- **Fix a score, live ball before its tee** (backend): a fix on the hole being played counts only once a sensor has seen the ball there. If the tee sensor missed the live ball and it has no strokes yet, a + is ignored (the count goes back).

## Your group during the round

- **Emptied names** (designer): before the round an open seat whose name is cleared gets its colour back; during the round a field left empty keeps its old name (the walkthrough's `Scr_grp`). Should the two match?
- **Your group open at the round's end** (designer): the walkthrough closes the page and moves to Results. Built: Results waits and comes 900 ms after the page is closed, so a name being typed is not lost.

## Hole in one

- **Coupon without Order** (venue, designer): a venue with the coupon but no Order has nowhere to use it. Built: the moment still plays and the ticket drops towards the nav's centre, with no dot. Does such a venue exist (Features per venue)? If so, how is the coupon used?
- **Ripple colour on Hole in one** (designer): since the phone check no text takes the player's colour, but the two ripples still do (the walkthrough's). Keep them, or make them white too?
- **Hole in one colours per venue** (designer): the dim (`rgb(7,22,12)` at 80%) and the ticket's ink are the walkthrough's CYNC colours, used for every venue. Should PAR and Tap Ins have their own?
- **A hole in one skipped** (designer): one that comes in on Scores, with Fix a score or Your group open, or with the app in the background never plays, even after you return (CONTEXT). A skipped first one still gives the coupon. Should it play when you come back instead?
- **The aced ball's next turn** (designer): if the ball that holed in one also has the next turn (first on the next hole), it fades back in on the tee as the moment ends, without the usual roll. Not designed; fine?

## Order

- **Menu photos** (designer): five photos are in (Coca-Cola, Lemonade, Iced tea, Water, Beer, in `assets/order/`), shown as the board shows its bottles. Until real photos come, the other 12 items borrow one of the five bottles as a stand-in (each item's picture key in the fake menu, `src/order/fake-order-service.ts`; `screens/order/item-picture.tsx` shows a key). Photos per venue?
- **Menu per venue** (venue, backend): one made-up menu with prices for every venue, from the fake's `OrderService.menu()`. The real menu and prices come from the venue's till.
- **Sales tax** (venue): 8% for every venue (`salesTaxPercent`), on the subtotal minus the coupon. Each venue's real rate?
- **Table code contents** (backend): what the QR on a table holds is a guess: a bare number, or a link with `table=12` or `/table/12` (`order/table-code.ts`).
- **Table icon** (designer): the design has none; ours is a plain drawn table.
- **Payments** (backend): a fake checkout. Real card holding, declines and receipts by email need a payment provider and an EAS dev build. Only a card's brand, last four and expiry are kept on the phone; what is typed goes only to `OrderService.addCard`, the provider's seam.
- **Delivery** (backend): an order counts as delivered after 9 s in the fake bar, one more hole played, or 90 min. The real bar should say so.
- **Order dot on Join** (designer): the coupon dot shows only while a round is going, so on Join almost never. Fine?

## Results

- **Home on Results** (designer): the walkthrough's last button is "Save my round", which this app does not have (DECISIONS: No Profile, no Save my round). Built: "Home" (the board's post-save label). Share opens the Share page (`docs/screens/share.md`). Confirm the label.
- **Leaderboard field** (backend, designer): the real numbers (the venue's last 30 days) need the backend; the simulator makes them up. Is the group meant to be in the field? Built: it is not, so "1st" means fewer strokes than everyone in the field.
- **Ties on the podium** (designer): not designed. Built: tied players share the place number, the block height and the crown; the headline is "It’s a tie!" for any tie (a single winner gets "Mike takes it!").
- **Leaderboard tooltips** (designer): the walkthrough shows a bar's count on a tap. Not built.
- **"You" on the leaderboard** (designer): the flag on this phone's claimed ball says "You"; with no ball claimed there is no "You". Fine?
- **Leaderboard labels** (phone check): two flags' labels are kept apart by an estimated text width (Lexend 600 13 per character), not a measured one. Check that long labels ("You · #1,284") never touch.

## Share

- **Share card date** (backend): the cards show the day Share is opened ("Tue, Dec 8"); the round carries no date. Should the round service give the round's date?
- **Skipped hole on the share grid** (designer): a hole with no strokes shows "–" on Every hole. Fine, or leave it empty as on Scores?
- **Ties on the share cards** (designer): not designed. Built: the headline is "It’s a tie!" and every player placed 1st gets the red circle.
- **The shared image** (designer): the PNG is the paper only, at the phone's resolution, upright, with clear rounded corners and no shadow (the walkthrough's preview has the same paper). Should it sit on a background (the venue's ground) instead?
- **Text with the share image** (phone check): Totals and With photo send the image and the share text, Every hole the image alone (the walkthrough's chat). Some apps keep only one of the two from the iOS share sheet; check WhatsApp and Messages.
- **The photo is not kept** (designer): leaving Share forgets the photo on the third card. Keep it for the round?
- **Camera permission text** (owner): the camera now also takes the scorecard photo, so iOS's camera prompt reads "Scan the QR code on your receipt to join your round, or take a photo for your scorecard." (`app.json`, needs a dev build to show). Confirm the words.
- **Share icons** (owner): the download and swap icons live in `screens/share/share-icons.tsx` until they are added to the shared `Icon` set; Save to Photos is its own button for the same reason.

## Return balls

- **Return balls after a relaunch** (designer): the app comes back on Results (the round is still joined) and Home brings Return balls back. Should it come back on Return balls itself?

## Stats

- **Stats header buttons** (designer): the board has Help left and Profile right; the app has no Profile and puts Help right on every screen. Built: the venue's mark left (as on Join and Return balls), at a venue with several courses a Change course button there instead (Lucide land-plot; owner, 15 Dec), "Course stats" (or the course shown), Help right. Confirm, or pick a left button.
- **Hole stats and the strip outside a round** (designer): the owner keeps Stats out of the round, so Hole stats and the 18-hole strip (which belong to the hole being played) are not built; the title switches course instead, where the venue has several. Are they gone for good, or do they come back somewhere (Results, Scores)?
- **Stats data** (backend): no venue history exists. Built: rounds generated per venue and day, seeded by date (`src/stats/fake-stats-service.ts`, behind `StatsService`), plus this phone's own finished rounds kept on the phone. The backend decides where the venue's finished rounds come from, how far back, and whether a player's round counts once per player or once per round.
- **Stats ground per course** (designer): the course picker is decided (DECISIONS › Course picker is an anchored menu); the ground keeps the colours of its own course (the round's, else the phone's pick) whatever course Stats shows. Should it take the shown course's colours?
- **Stats opening period** (designer): Today shows an empty rail until the venue's first round ends (11:00 in the generated data). Built: opens on Today, or on Week (then Month) when nobody finished a round today. Alternative: always Today.
- **Empty period** (designer): early in the day nobody may have finished a round. Built: zeros and one line in the rail, "No rounds finished yet today." Not designed.

## Later features

- **Switching balls** (designer): a player moving to another ball after the round has started. Not designed; for now a ball is only let go of before going on from Your name.
