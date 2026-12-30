# CYNC Minigolf app: decisions

## Goal

An iOS-only React Native app, rebuilt from the ground up. The designs are the spec for visuals and motion; prototype code is not reused.

## Design reference

Cync Minigolf Screens (design canvas): https://claude.ai/artifact/F5qm6bSVjFMV9GeuN5EtT9

Design tokens come from the designs themselves: colours, gradients, type, radii and spacing are read from All screens and the App walkthrough per venue. The older `design-tokens.json` is out of date and not used.

Joining a round: scan the QR on the receipt (4-digit code as fallback). No Bluetooth.

## Data source

No backend exists yet. The app talks to a typed round-service interface, and we write the event contract ourselves. Until the real system exists, a local **simulator** sits behind that interface and fires realistic events (joins, strokes, turn passes, hole in one, round end), so a full round can be played on the phone with no hardware. Later the real backend replaces the simulator behind the same interface, and the contract becomes the spec handed to whoever builds it.

### One seam (15 Dec)

`src/backend` picks the implementation behind `RoundService`, `OrderService` and `StatsService` by `EXPO_PUBLIC_BACKEND` (unset or `fake`: the simulator, the fake bar and the generated venue history); stores get only the interfaces, and the fake's dev controls reach `src/dev` through `backend/dev-controls.ts`. A build that picks another backend leaves the simulator out of the bundle. Order's menu comes from `OrderService` too (null until in; Order shows its ground meanwhile), and a typed card goes straight to `OrderService.addCard`, the payment provider's tokenising seam.

### Event contract (draft)

`ballAtTee(hole, ball, course?)`, `stroke(hole, ball, course?)`, `ballHoled(hole, ball, course?)` (`course` where the venue has several), `scoreFixed(hole, ball, strokes)`, `playerJoined(ball)`, `playerReleased(ball)`, `playerNamed(ball, name)`, `roundEnded`, `nextRoundStarted(round)`. Raw events plus the course, nothing derived: the app computes the turn, scores and rankings with pure functions, so one set of rules runs on the simulator and on the real backend.

### Simulator controls

The simulator plays a believable round by itself (gaps between strokes, an occasional hole in one or a hole played past the cap) at 1×, 5× or 20× speed. A hidden dev panel lets you step in: stroke or hole a ball, put a ball on a tee, jump to a hole, force a hole in one, end the round. The dev panel is left out of production builds. A small dev strip floats over every screen (fold it, drag it to either edge; it keeps clear of the bottom's buttons and folds while the keyboard is up) with the actions that screen needs, and Panel, the venue and Reset; it replaces the Dev link. On the round: Stroke, Holed, Hole in one, Coupon hole in one, End, autoplay (Next hole, To the last turn, Replay, the coupon switch and Redeem are in the panel only). It is a view over the navigator (mounted in the root layout), not a page, so no screen loses focus, the round is not covered and a moment plays while you watch. On Join and Results, New round, → Round, Open round and Finished round start a round with the balls (2–6) and holes (9 or 18) picked above them, kept across launches. Coupon hole in one takes a coupon already given back first (the simulator turns the holes in one so far into twos and forgets a coupon used, and the app joins that round again). (Superseded 21 Dec: Every hole in one earns a coupon; it no longer takes anything back.) Autoplay carries on from where the round is: steps for holes already played by hand are skipped. Replay takes the simulated round back to just before the last hole in one, joins it again (a fresh round screen) and sends that holing again; what came after it is dropped. The dev tools have their own plain dark look, not the product's. Like the panel, the strip renders nothing in production (`__DEV__`).

### Resume

The round service holds the round. The app saves the join code, and on relaunch it reconnects and returns straight to the current state: the round's screen if this phone had gone on to the round (Join the round on Your group; saved too), otherwise Your group. In the simulator the round lives on the device. (Refined 21 Dec: a relaunch mid-setup lands on the step the guest was on; see "A relaunch mid-setup".)

### One phone in M1

Other players' phones joining are simulated. A real multi-phone relay is the first piece of the real backend and comes after M1.

## White label

One codebase. No forks. Everything that differs between venues lives in a **venue config** (see `GLOSSARY.md`):
- **Brand:** colours and gradients, display and body fonts with their letter-spacing, logo marks, app name and icon.
- **Rules:** the stroke cap. The course and its par come with the round from the round service, so a venue can run more than one course; with several (PAR), the tee a ball lands on decides (14 Dec, below).
- **Features:** Order, the coupon and Stats, each on or off.

Screens never hard-code a colour, font or rule; they read them from the current venue. A real layout difference becomes a feature flag or a small component per venue, never a copied screen. All three designed venues (CYNC, PAR, Tap Ins) are built from M1 on, and the dev panel switches between them.

### Sand Valley replaces PGA Frisco (2026-12-16, owner)

PGA Frisco is dropped; Sand Valley (sandvalley.com) is the fourth venue, to see the app in a brand from outside the canvas. Only its fonts, mark and ground differ. All its fonts are free (Google, OFL) on iOS and web, with no Adobe kit and no licence: DM Serif Display for display at every weight (closest free face to the site's Ivyora Display, a high-contrast display serif, with lining digits by default; its one weight carries numbers as firmly as the others' bold), Rubik for labels (the site's buttons, nav and tags: Medium, SemiBold from 600, caps 0.1 em) and Hanken Grotesk for body (the site's text font, a step lighter than nominal). Ground from the site's scrolled header `#425253`: `#485A5B` → `#425253` → `#2A3637` (top as light as keeps cream text at 7:1), sheet `#516566`/`#445656`, card `#323E3E`, cup edge `#4A5B5C`, ink `#425253`, round buttons a light teal of the ground, `rgba(150,215,210)` at 0.14 and 0.38. Mark: the logo's SV monogram, one colour, on the ball and the scorecard. **Revised (2026-12-16, owner):** the grey ground was too flat, so it is the site's dark teal (`#2E4042`, its buttons and dark sections) pulled toward its pines and fairways: `#2D5B57` → `#254B49` → `#152B29` (cream 7.2:1 at the top), sheet `#326562`/`#2A5653`, card `#1C3836`, cup edge `#27504D`, ink `#254B49`, round buttons `rgba(125,212,206)`; the colours above are superseded. DM Serif's digits read too thin at score sizes, so the theme gained a `figures` role (scores, counts, keys, prices, podium places, the ball; every other venue keeps its display face there) and Sand Valley sets it in Rubik Medium/SemiBold, as the site sets its own numbers in its sans. What PGA Frisco brought stays for any venue: a brand's optional `webFontKit` with per-weight `webFaces`, display capitals centred mid-line from each face's measured metrics, and a licensed face falling back to its family's lighter file before a stand-in.

### Shipping

Each venue will eventually be its own App Store app, with its own name, icon and store page, built from the same code with one EAS build profile per venue. The venue stays data that the app reads, so one shared app would also work without a rewrite.

## Audience and devices

- **US audience, English first.** No i18n library. Use US formats: dollars, dates and so on; words and formats go through the copy catalogue and the formatters (Copy and formats, 2026-12-15).
- **Test phone: iPhone 13 mini** (375×812 points), narrower than the 390×844 designs. Layouts flex to the width, and the 13 mini is the device to check against.
- **Expo Go for M1.** Move to an EAS dev build when something needs one (likely payments in M2).

## Group model

The terms are in `GLOSSARY.md`. In short: phones are optional, there is one player per ball, all phones share one game state, and there is no host. Any phone can fix any score.

## Scope and milestones

1. **M1, core loop**: Join → Pick ball → Your name → Your group → Round not started → In round → Scores → Fix a score → Hole in one → Results (podium, against par, leaderboard) → Return balls. Runs against the simulator, fully animated, on a real phone.
2. **M2, Order and Stats**: Order is the full flow with a fake checkout. Stats uses the version on the All screens page and App walkthrough; outside a round only Course stats (owner, 14 Dec, below); the "Stats (ideas)" page is not the spec.
3. **M3, Share**: the share scorecards, built ahead of M2. No Profile and no Save my round (below).

### Out of scope

Side bet (scrapped), and the BLE version page (dead for now).

### Spec source

The "All screens" page and the App walkthrough are the design, and nothing else is. The other pages (ideas, Hole in one, BLE) are where options get explored. A decided option is moved into All screens and the walkthrough, so code never reads the other pages.

### Motion reference

The App walkthrough's own code. Durations, easings and sequencing are read from it and rebuilt in Reanimated; the prototype code itself is not ported.

### When a design changes

The user says which screen changed, and that artboard is read again and the code updated. There is no automatic syncing.

## Game rules (decided 2026-12-04)

- **Turn order:** hole 1 goes round in group order. The order the balls first played hole 1 in is kept on every later hole. A ball that never played hole 1 goes after the others.
- **Ties** are just ties: tied players share a place (1, 1, 3), with no tie-break.
- **Hole in one:** only the sensors make one. A fix to 1 doesn't create one, and a fix away from 1 takes it back. A coupon already given stays given.
- **Ball in the cup with no stroke counted:** it counts as 1 stroke, and so as a hole in one.
- **Skipped hole:** it stays at 0 and doesn't count towards the total or vs par until someone fixes it, which players will usually do later.
- **Round start:** any sensor event starts the round.
- **One ball per phone:** a phone claims one ball. Until the player goes on from Your name the choice is not locked in: Back from Your name releases the ball (an open seat again), so the player can pick another. Switching balls during the round is a later feature (not designed yet).
- **Joining late:** a phone may join a round that has already started. It goes through every step (Join, Pick your ball, Your name, Your group) like any other; nothing skips them.
- **Same names:** two players may have the same name. The app does not check names against each other. (Superseded 28 Dec: The playthrough on the iPhone 13 mini.)
- **Phone identity:** the app makes up a phone id once, keeps it, and sends it when joining. The round service uses it to check claims and names, and to give a relaunched phone its ball back. The real backend takes this into its contract.
- **Round end:** when every ball has finished the last hole, or when the round service sends `roundEnded`. It sends that when the balls are returned, or when the desk ends the round by hand.

### Your group during the round (step 4.8, 2026-12-06)

- **A page, not a sheet.** The walkthrough opens it as a page over the round that glides in like a push and back out on close, with the round underneath. Built as its own route (`/group`) pushed over `/round` with the app's Glide, so the round screen stays mounted and keeps up with the game, and the motion is the one every screen change already uses (the stack's 260 ms cross-fade carries the header icons and the nav; the walkthrough's in-circle icon swap is not rebuilt).
- **Your own name is a field mid-round** (GLOSSARY › Names: a phone edits its own player's name and the open seats'). A friend who joined on their own phone stays locked.
- **An emptied field keeps its old name** during the round (the walkthrough's rule), unlike the onboarding Your group, where an emptied open seat gets its colour back (OPEN: Emptied names). (Superseded 18 Dec: An emptied name is the colour, also in the round.) Same names stay allowed, so there is no "Taken". (Superseded 28 Dec: The playthrough on the iPhone 13 mini.)
- **The round goes on underneath.** A hole in one while the page is up is missed and plays on return if still due (Hole in one, missed and per venue, 18 Dec), and Results waits until the page is closed (as with Fix a score open).
- **Round not started's instruction sheet** no longer comes back each time the screen regains focus once it has been put away (coming back from Your group or the dev panel); the (i) brings it back. Before it has been seen it still comes up 420 ms after the screen is back.
- **One row component for every seat** (`SeatRow` in `GroupList`): a seat claimed live keeps its `PlayerRow`, so the arrival (name and tag up from 4 px, the ball to full) plays. Before, the open seat and the joined row were different components, so the row was remade and the arrival never showed (onboarding Your group too).

## Stack

| Concern | Choice |
|---|---|
| Framework | Expo, Expo Go first, then EAS builds to TestFlight |
| Routing | Expo Router |
| Animation | Reanimated 4 |
| Ball + effects | React Native Skia (ball is a 2D shader sphere) |
| Gestures | React Native Gesture Handler |
| Sheets | Our own `Sheet` on Reanimated (decided 2026-12-04, step 4.4): the designed sheets are floating cards with fixed timings, so @gorhom/bottom-sheet would only add weight. Every sheet can also be pulled down to close (owner, 2026-12-29), on Gesture Handler in the same `Sheet`: the card follows the finger and the scrim fades with it; past 40% of its height or on a flick down it closes, else it springs back (no bounce under Reduce Motion). In a list inside a sheet the pull closes only from the list's top. A sheet that refuses to close (paying) comes back. No haptic and no handle. |
| QR scan | expo-camera |
| Styling | A venue theme (shared tokens plus each venue's brand, read from the designs) provided through context, with StyleSheet |
| White label | Venue config, plus one EAS build profile per venue (`app.config.ts`) |
| State | Zustand (TanStack Query once there is a backend) |
| Haptics | expo-haptics |
| Quality | Strict TypeScript, ESLint, Prettier |
| Tests | Jest + React Native Testing Library, Maestro |

### Checks on commit, everything in CI (owner: lean, fast commits; 2026-12-15)

- **On commit** (simple-git-hooks + lint-staged, `lint-staged.config.js`): prettier and eslint on the staged files only. Typecheck and tests left the hook (owner, 2026-12-16): every commit re-checking the whole project, on top of the checks already run while working, made local work slow; CI covers them.
- **In CI** (`.github/workflows/ci.yml`, every push and pull request, Node from `.nvmrc`): `npm ci`, typecheck, lint, knip, the full jest suite and `expo export --platform web` as the build check. 
- **Locally,** `npm run check` runs typecheck, lint, knip and every test.
- **Web end-to-end (2026-12-16, after the web app was found broken in Chrome at Pixel 9 size):** Playwright (`playwright.config.ts`, flows in `e2e-web/*.e2e.ts`, `npm run e2e:web`) runs the shipped static build (`expo export --platform web` into `dist-e2e/`, served by `expo serve` on 8093) with the desk round at 20× and a fixed seed, at 412 × 923 and 375 × 812, touch only. Flows: a whole round from Join through Results and Share back to Join (as the Maestro flow), and the bottom nav Join ↔ Order ↔ Stats ten times. Every test fails on any console error or warning and any page error (`e2e-web/app-test.ts`, allowlist with a why per entry), and every tap goes through `tap()` (`e2e-web/tap.ts`), which first checks that `elementFromPoint` at the target's centre is the target, so an invisible layer swallowing taps fails with what sits on top. Its own CI job uploads the HTML report and traces on failure; not in the commit hook or `npm run check` (an export and a 2½-minute round). Locally it uses the installed Chrome (`E2E_WEB_CHANNEL`, `E2E_WEB_URL` to test a running dev server instead). Return balls only shows when the balls are still out, which at 20× they rarely are.
- **Why simple-git-hooks:** one small package with no dependencies, writing a plain `sh` hook that Git runs the same way on macOS and on Windows (Git Bash); `npm install` sets it up (`prepare`). Husky would add a `.husky/` folder for the same job. `SKIP_SIMPLE_GIT_HOOKS=1` skips it once.
- **Cost:** before screens were skipped, a commit touching shared code pulled in every screen that renders it (Round, Share, Your group) and took 1.5–3 minutes.
- **Lean tests (owner, 15 Dec):** a test protects a rule or a user-visible behaviour that could break; no tests of styles, measurements, test IDs or constants, queried by role, label and text. Every test holds Jest's default 5 s. A whole round's rules are tested on the simulator (`src/round/full-round.test.ts`, `autoplay.test.ts`); on screen, one run plays two holes into the hand-over to Results (the 18-hole screen run took 2–4 minutes). `src/testing/jest-setup.ts` mocks expo-router for every file (the real one took seconds to load in each) and steps Reanimated's frames 16 ms apart under fake timers (it scheduled one every 1 ms).

### Why 2D for the ball

It is always seen face-on, a shader covers every design (spin, roll, flight, flat-to-3D, cup clipping), and up to 8 balls on screen stay cheap. Add three.js only if a design needs a real 3D scene.

### Ball decisions after the step 1 spike (2026-12-04)

Checked on an iPhone 13 mini in Expo Go at 60 fps:

- **In round dial:** every ball on the dial is a 3D shader `Ball`, and they all roll together when the turn passes (3 to 4 at once), as designed.
- **Drag to spin on Your name:** first left out as a stand-in for the sensors; the owner asked for it as a player feature on 7 Dec (see Spin the ball, step 4.13.5).
- **Seat balls** (Pick your ball, Your group, Return balls): drawn with the same `Ball` at rest, so the 3D ball lands in its seat without a jump.

### Ball fixes after the In round phone test (2026-12-05)

- **The print faces you when a dial ball rests.** The dial sees its balls a little from above (pitch 0.35, the walkthrough's dial pitch), but its poses only set the rest pitch and left the pitch at 0, so the two never cancelled and every ball rested with its print 0.35 rad (20°) above the middle, turned up and away. The dial's poses now carry the same pitch as their rest pitch (`restingPose` does it by default), so a resting ball shows its count or logo straight on. The view from above stays: a ball still spins about an axis leaning towards you, so a rolling print curves up towards the sides. Durations, easings and the roll are unchanged.
- **Numbers on the ball in the venue's display font.** The putt count or initial on a ball is set in the venue's display font: Unbounded 800 for CYNC and PAR (as the walkthrough draws it), New Kansas Bold for Tap Ins (its Fraunces stand-in when the licensed file is not linked). The walkthrough printed Unbounded for every venue only because its Tap Ins font swap did not reach the canvas. The face is the display typeface's `ballFace`, or else its 700 face. One size (380 on the 512 print) fits all three: measured, their digits stand 273 to 309 tall and Unbounded's are the widest; a glyph whose ink is wider than 90% of the print (Unbounded's W) is drawn smaller. Each face is loaded once and kept, so a venue switch only loads a new face; if a face fails to load, the balls show the venue's logo.
- **Initials centred in every venue's font (`CentredGlyph`).** The initial on a ball dot was set 12/12, but every display face's natural line is taller (ascender − descender: Unbounded 1.24 em, New Kansas 1.228, Fraunces 1.233, i.e. ~14.8 pt at 12). With a lineHeight below that, React Native on iOS skips its centring baseline offset (`RCTApplyBaselineOffset` bails out) and TextKit squeezes the line, so the letter lands where that font's ascender and descender put it, not in the middle. Tap Ins' fixed tracking also added 0.42 pt after the letter, pushing it left. `CentredGlyph` keeps the style's font and size but sets no lineHeight (the font's own line box), no letter-spacing, and moves the capital's ink onto the box's centre by (−descender − ascender + capHeight) / 2 em, from each face's hhea and OS/2 metrics (`src/theme/fonts/font-metrics.ts`, checked against the font files by a test). At 12 pt: Unbounded 0, New Kansas Bold +0.10, Fraunces −0.14, Lexend −0.30, Hanken Grotesk 0, Area Normal +0.48. Advance-centred horizontally (no per-letter ink nudge).
- **Number ring centred in every venue's font (`centredNumberStyle`, `numberNudge`).** The hole number in the nav's ring sat low on the phone, for the reason the initials did: it was set 20/20, under every display face's natural line (Unbounded 24.8 pt at 20), so iOS dropped React Native's centring offset. Its tracking also went after the last digit (−0.5 in Unbounded, Tap Ins' fixed 0.7), shifting it sideways. The ring now sets no lineHeight (the font's own line box), moves the digits' ink onto the box's centre from the face's metrics (the capital's offset: every display face's digits are lining and, measured from the font files, their flat tops stand within 0.15 pt of the cap height at 20 pt; Unbounded 0, New Kansas Medium +0.09, Fraunces −0.23), keeps the tracking between digits and makes up for the trailing half (half of it back). The walkthrough's `NB_OPTICAL` nudges were measured in a browser on digits centred in their line box with the trailing tracking still there, in Unbounded 500: they stay for Unbounded (CYNC, PAR; with the browser's trailing half-space put back, the net nudge is the table's own) and are not used for Tap Ins, whose digits are geometrically centred. The rolling column is unchanged (each number centred in its own 50-tall cell). Checked by tests against the font metrics. (The cup, 14 Dec, re-derived the table for 22: The nav's centre, below.)

### Scores (step 4.6, 2026-12-06)

- **On the round's screen.** Scores is not a route: the hole and the card stay mounted on one ground and swap with the Glide (the walkthrough's `glideView`), the header title and the Number ring as the switch, only once the round is on.
- **Places count settled holes only (`settledRanking`).** The walkthrough ranks on the holes everyone has finished ("so going last never puts you ahead"). The domain now gives a second ranking, over only the holes every ball is done with, so the screen still counts nothing. Ties share a place, so before any hole is settled everyone is "1st". Vs par in the totals is the ball's own (`vsPar`, its counted holes, the current one once it is done).
- **Sideways scroll is a native scroll view** (1:1 with the finger, momentum, rubber band), resting on a column (iOS `snapToOffsets`). The edge fades are a `MaskedView` (`@react-native-masked-view/masked-view`, part of Expo Go), so they work on every ground and over the box; each fade follows the finger over its own length instead of switching at 2 px.
- **After the first phone check (2026-12-06):** the title switch takes the wider title's width (measured), so the chevron stays put and clears "Scores" by the designed 4; the band's piece behind the hole number shows only while the tiles are at the start (gone within 4 points of scroll either way, the bounce included, with the finger), and the band's left end rounds like its right in step, so it never looks cut off; the heads and the totals ("TOT" included, which now scrolls with them) run to the card's left edge, and only the tiles stop at the hole numbers.
- **Rows close up on shorter phones.** On the 13 mini the 18-hole card is 35 too tall; its rows go from 23 to 21 (tiles stay 18). Never closer than 2 over a tile; past that the card scrolls up and down.
- **Tiles:** a skipped hole (left with no strokes) shows "–" until fixed (owner, 18 Dec; VoiceOver "skipped"), a hole not reached is an empty tile; a ball the sensor counts out of turn shows a playing (dashed) tile; a fixed score keeps its dot (from `fixed` in the game state).
- **A hole in one while Scores shows** is missed: the moment plays back on the hole view if it is still the latest and its hole still being played (Hole in one, missed and per venue, 18 Dec).

### Fix a score (step 4.7, 2026-12-06)

- **On the hole view, as the walkthrough.** The pen opens an edit view in place (× · ‹ Hole N › · ✓, the intro where the dial was, − count + per row). From Scores the pen glides back to the hole. Scores' `renderCell` stays unused.
- **A draft until Done.** − and + change a draft on this phone; ✓ sends each changed score as its own `scoreFixed` through the round service, and the screen shows it once the event comes back. × sends nothing. The draft is kept per hole while open.
- **A fix to 0 while the ball is playing the hole.** The walkthrough lets the live ball go down to 0 (a stroke counted by mistake). The domain now takes a fix to 0 only while the ball is still on that hole and not done; a finished hole keeps at least 1. The service sends 0 on and the game decides, so the backend need not know.
- **Limits:** done holes 1 to the cap (a skipped hole from a dash to 1); the hole being played 0 to the cap; holes not played yet cannot be fixed; ‹ › reach the first hole to the one being played. Done holds every draft to the limits as they are when it is tapped.
- **The game goes on underneath.** Steppers nobody touched follow the game; a stepper changed here keeps its number. A hole in one while open is missed and plays on return if still due (as on Scores).
- **Results waits for an open fix.** When the round ends with Fix a score open, Results comes 900 ms after it closes, so a fix to the last hole is not lost.
- **One fade rule for the swap** (`useFadeSwap`): out 200 ms CSS ease-out, in 280 ms on `out`, the editor's parts 60 ms later; the walkthrough's instant header and row swaps cross-fade the same way.

### Hole in one (step 4.9, 2026-12-06)

- **The walkthrough is the spec.** All screens has no Hole in one board; the walkthrough's `Scr_ns` moment (the Ticket coupon and the Tint title, picked 27 Nov) is built. The "Hole in one" ideas page is not. The motion is rebuilt from its timings on one UI-thread clock (`moment-plan.ts`), not ported.
- **The coupon is in the game state.** `game.coupon` (`{ ball, hole, redeemed }`) replaces `firstHoleInOne`. The round's first hole in one gives it, and it stays given if a fix later takes that hole in one away: a drink already shown is not taken back. A `couponRedeemed` event uses it, once per round across every phone. The round service sends it (`redeemCoupon`, turned down with `noCoupon` or `alreadyRedeemed`); Order's checkout (M2) will call it. The dev panel sends it as another phone. (Superseded 21 Dec: Every hole in one earns a coupon.)
- **A free drink only.** The walkthrough draws a drink or a snack at random per phone. GLOSSARY says a free drink, and a prize must be the same on every phone (OPEN: Coupon prize).
- **The turn is held on screen, not in the game.** The game passes the turn as soon as the ball holes; the sensors and other phones go on. While the moment plays, the screen shows the game with the turn held on the ball that holed (`holdTurn`): its 1, its row live, its hole. As the moment passes it on, the dial rolls as on any turn. Two in a row queue; Results waits for a moment to finish.
- **Skipped means never played.** A hole in one that comes in on Scores, with Fix a score or Your group open, before the first ball has landed or with the app in the background is marked seen and not played later (GLOSSARY: only on the hole view). (Superseded 18 Dec: Hole in one, missed and per venue.) The coupon is still given. The dev panel over the round does not count as covered, so holes in one made from it play as you go back.
- **No jump at the handoff.** The dial lends the live ball once it is still. The layer's ball copies its pose on its first frame, and the dial hides its own on the second, in the same UI frame as the layer shows its shadow. At the end the ball is given back out of sight. If it is still on the tee (it has the next turn too), it fades back in.
- **The dim is the walkthrough's.** `rgb(7,22,12)` at 80% over everything (header and nav too) behind the coupon, the same in every venue (OPEN: Hole in one colours per venue). (Superseded 18 Dec: Hole in one, missed and per venue; per venue, CYNC keeps these.) A later one never dims.
- **Reduce Motion: fades only.** The ball fades out where it stands (no hole, no drop, no ripples); everything else fades in place in 200 ms; the nav and the label only fade. The walkthrough's `calm` mode still drops the ball.
- **No haptics** at first (the walkthrough implies none); now see Haptics in round.
- **"Order your drink"** ends the moment and opens Order on Drinks; since 15 Dec at once, with no flight (below). If that hole in one ended the round, Results waits until Order closes.

### Hole in one after the first phone check (2026-12-06)

- **No text in the player's colour.** Built differently from the walkthrough (its Tint pick) after the phone check: "Hole in one!" is white over the coupon's dim and the venue's text colour for a later one, never the player's colour, and has no shadow. Only the ripples keep the player's colour.
- **Animated values read the clock themselves.** Reanimated subscribes a derived value or animated style only to the shared values in its own closure, not to those read by a helper function it calls. The layer's shadow, dim, ripples and coupon buttons read the clock through helpers, so they froze on the frame they were made in: the ball's full shadow stayed seconds after the ball had gone. Each now reads `clock` and `backAt` directly; the rule holds for all motion code.
- **The hold starts in the render the hole in one arrives in.** Before, the dial got one render with the turn passed (the queue is filled in an effect), started the balls rolling on, and then had to roll them back when the hold came in.
- **Soft cup edges.** Every edge in the cup shader fades over 1.5 screen pixels (smoothstep, measured from the drawn size: runtime shaders have no fwidth), matching the walkthrough's supersampled cup; 1 px read hard on the 3× screen.
- **The coupon crash: a worklet's default parameter.** The round's first hole in one closed Expo Go every time, with no red screen; later ones played. The cause (found with switches that left each part of the moment out, 7 Dec): `buttonAt` had default parameters that read its closure (`fade = MOMENT.buttonFade`). Compiled for the UI thread, a worklet's defaults run before its closure is unpacked, so the first frame of Order your drink's and Keep playing's styles threw a ReferenceError on the UI thread, which takes the app down. Jest runs worklets as plain JS, where `MOMENT` is in scope, so no test saw it. Rule: no default parameter in a worklet; lint enforces it (`noWorkletDefaults` in `eslint.config.js`: the 'worklet' directive, the Reanimated hooks and the gesture callbacks). It replaced a test that compiled every worklet (40 s of every run), 15 Dec.
- **No MaskedView in the moment.** First blamed for the crash (wrongly). The coupon is still clipped by plain views rather than `@react-native-masked-view/masked-view` (a legacy Paper view on iOS, run through the New Architecture's interop layer): one copy of the ticket in a box that ends at the hole's middle (it grows to the whole screen once the hole has shut), one in the lower half of the hole (a circle clip squashed to the hole's ellipse, its content unsquashed), hidden once the hole has shut; they meet on one pixel row and never overlap. The look and timing are unchanged.

### Results (step 4.10, 2026-12-07)

- **Three steps, one screen.** Podium, against par and the leaderboard are cards on one stage, all mounted; only the current one shows and takes touches. Next, the step track and a sideways swipe change step (the card follows the finger; owner, 2026-12-29), also when the swipe starts on the against par chart: there a tap, or a finger held still for 150 ms and then dragged, picks holes (owner, 2026-12-29); the balls fly between steps (the walkthrough's flyers) and the steps' own dots show in the frame they land, so no frame is empty.
- **The race comes from the game state.** `game.scores[ball].running` (new) holds the total and vs par after each course hole over the counted holes; a hole that does not count keeps the one before. The screen counts nothing.
- **The leaderboard's field comes from the round service.** `RoundSession.scoreField()` gives players per total on the course over the last 30 days; the simulator makes one up per course and seed (about 1,100 to 1,450 players). A place in the field is 1 + the players with fewer strokes (`fieldPlace`); the group is not in the field, and tied totals share a place.
- **Ties share the podium.** Tied players share the place number, the block height and the crown; the headline is "It’s a tie!" for any tie, so it stays on one line. Not designed; confirmed as built (owner, 18 Dec).
- **"You" is the claimed ball.** The leaderboard labels the flag with this phone's ball "You · 12th".
- **Home, not Save my round.** The last button is the board's post-save "Home": the app has no saving (No Profile, no Save my round). Home and × lead on to Return balls (4.12).
- **The podium fits short screens** by taking points off the blocks (the same shares, never under 55%) rather than scrolling.
- **Fireworks are Skia, closed form.** Each spark's place is worked out from its burst's time (no simulation), so a frame hitch never leaves a spark behind; they cut holes for the cards and buttons over them as the walkthrough does. Off under Reduce Motion.
- **Dev: Finish and Finished round.** The dev strip's Finish (round) plays the rest of the round at once (`playToEnd`, the balls not returned); Finished round (Results) starts a new round, joins it, goes on to the round and finishes it, so Results comes again.
- **After the first phone check of Results (7 Dec).**
  - **The podium reveal starts as the screen arrives.** The podium is drawn from the screen's first frame in the reveal's starting state (sized before the stage is measured) and the reveal starts in the mount's layout effect, so the screen's Glide (260 ms) is over by the first block (300 ms), as in the walkthrough. Before, the podium mounted at rest once the stage was measured and was revealed a frame later through `requestAnimationFrame`.
  - **The rest of the round at once plays no holes in one.** An update that finishes more than one turn and ends the round (Finish, or a phone catching up) has its holes in one seen, not played (`finishedAtOnce`), so Results is not held up by a queue of moments. The coupon is the game's and is still earned. A hole in one that ends the round by itself still plays.
  - **The race plays once.** It plays the first time its step is reached; coming back to it (either way) shows it at rest, and a tap on its bar still replays it on the chart. The flyers aim at the frame the race card last set (a shared value set from JS reaches the UI thread later, so reading it back could give the frame before), or at the race's own frame while it plays.

### Return balls (step 4.12, 2026-12-07)

- **The desk ends it.** The walkthrough has no button on Return balls (its tap on the balls stands in for the desk). The game state now says when the balls are in: `game.ballsReturned`, set by `roundEnded` (sent when the balls come back or the desk closes the round). Return balls then leaves the round and glides forward to Join a round, as the walkthrough's `push('scan')`.
- **Home and × both lead to Return balls** (the walkthrough: "Results (Home or Close) goes to Return balls"), gliding forward. With the balls already in, they skip it and leave for Join a round, also forward (before, Home glided back).
- **Leaving is one hook** (`useLeaveToJoin`): glide forward, `dismissTo('/')`, and let go of the round once the screen has unmounted, so it never shows empty. Results and Return balls share it.
- **The nav is Join's** (76 tall, tabs at 45%) with a new centre: the flag (`roundOver`), not a button (now in the cup: The nav's centre, below).
- **"Both" for two balls**, not the board's "all two".
- **Dev:** the strip's "Balls returned" sends the desk's check-in; autoplay sends it 30 to 90 s after the last hole, so an autoplayed round ends on Join a round by itself.

### A round with no dev tools (step 5, 2026-12-07)

- **The desk round.** The simulator always has a round open at one join code, standing in for the receipt the desk prints: `EXPO_PUBLIC_SIM_JOIN_CODE`, default **1234**. Typing it (or scanning a QR with it) joins that round; any other code is still wrong, so the shake can be seen. Once that round has ended (`roundEnded`), the same code opens a fresh one. Rounds started from the dev panel keep their own codes and stay paused until played, as before.
- **It plays itself.** Autoplay starts once a phone claims its ball (so no seat is taken from under you while you pick), at `EXPO_PUBLIC_SIM_SPEED` (1, 5 or 20; default 1): other phones drop in, the group tees off and plays the 18 holes, and the desk takes the balls back (`roundEnded`) 30 to 90 s (at 1×) after the last holing, which takes Return balls on to Join. `EXPO_PUBLIC_SIM_SEED` makes every desk round the same one. The settings are read when Metro bundles: `EXPO_PUBLIC_SIM_SPEED=20 npx expo start`. A round at 1× takes about 45 minutes, at 20× about 2½. The first hole in one's coupon waits for a tap (Keep playing), as designed.
- **Proof in Jest.** `src/round/full-round.test.ts` plays the desk round through the store and the simulator on fake timers, from joining to the balls being returned, and joins a fresh one after. The routes are not rendered: Skia, the camera and the router would all need mocks.
- **Maestro** (`.maestro/full-round.yaml`, steps in `.maestro/subflows/`, `npm run e2e`): only the real UI, by `testID` (`join-code`, `keypad-<digit>`, `seat-<ball>`, `name-field`, `pick-ball-button`, `coupon-keep-playing`, `results-next`, and each screen's `*-screen`): type the code, take the first seat, name it, Join the round, tap Keep playing if the coupon comes, then Next, Next, Home, and wait for Join. At 20× the balls are usually back before Home, so Home goes straight to Join; slower, Return balls shows and leaves by itself. **Not run yet** (Maestro is not installed here).
  - **Locally (a Mac):** Maestro's iOS driver needs macOS and the iOS Simulator, so it cannot run on Windows (the app is iOS-only). Install Maestro and Expo Go in a booted simulator, start Metro with `EXPO_PUBLIC_SIM_SPEED=20 npx expo start`, then `npm run e2e`. The flow clears Expo Go's state (no saved round to resume) and opens `EXPO_URL` (default `exp://127.0.0.1:8081`); override with `maestro test -e EXPO_URL=… .maestro`.
  - **A build instead of Expo Go:** `maestro test -e APP_ID=<bundle id> -e EXPO_URL= .maestro` (no link: the app has its JS inside). A development build (`expo-dev-client`) also needs `EXPO_URL` set to its dev-client link to load from Metro.
  - **CI** needs an installable simulator build made with `EXPO_PUBLIC_SIM_SPEED=20` and a macOS runner. Not set up; the options are in OPEN: Maestro in CI.

### Spin the ball (Your name, step 4.13.5, 2026-12-07)

The walkthrough's touch and spin (its `spinCtl`), rebuilt. The onboarding screens have no spec pages; the code and this entry are the spec (owner, 18 Dec).

- **When.** Only while the ball floats on Your name (the sway): not during the rise, Back, the glide to Your group or back. A finger on the ball itself (its 136 pt spot, lifted with the keyboard) spins it; the name field and the rest of the screen are untouched. The ball stays one image for VoiceOver (no new focus stop).
- **Drag.** The spot under the finger rolls with it in any direction: a move of d points turns the ball d / radius radians, about the axis across the move. The ball trails the finger a little, as if it has weight (it closes the gap at 16 per second, e^(−16 t)). A finger landing on a coasting or settling ball catches it.
- **Fling.** The speed is the moves' (each half the last one plus half the new), at most 20 rad/s per axis. Held still for more than 90 ms before letting go, there is no fling. Let go, it coasts, slowing by e^(−0.95 t).
- **Settle.** Below 0.65 rad/s it turns back to the logo on a critically damped spring (stiffness 13), the long way round if that keeps it rolling the way it was going (when still faster than 0.25 rad/s), and rests logo forward.
- **Moving on.** Continue (to Your group) rolls it home over the 1 s glide: on the way it was spinning, slowing, landing on whole turns as the glide ends, so the logo never snaps. Back to Pick your ball does the same over the 0.7 s unwind (the walkthrough's Pick your ball ball has no spin: our choice). The finger is ignored meanwhile.
- **Reduce Motion.** Dragging, the fling and the settle stay, as in the walkthrough (it is the player's own motion); the ball's moves away jump as before, so the spin is simply cleared.
- **Feel (owner, 2026-12-29).** The ball clicks as it turns, like a well-made dial or the iOS picker wheel, all through the drag, the coast and the settle. One tick per whole turn was too little; a first try with heavy impacts, up to 20 a second, was "too much and not satisfying anymore". So: light, and every click apart from the next.
  - **Clicks** count the angle rolled in any direction. The detent is 30° plus 0.07 s of the ball's speed, so it widens as the ball goes faster: about 10 clicks a turn at 1 rad/s (1.7 a second), 7 at 5 rad/s (5.5 a second), 3 at 20 rad/s (10 a second, the most there is). As a fling runs down they spread out one by one. What is left over after a click is dropped, not carried, which keeps the gaps even.
  - **Strength:** `tick`; `tap` on a fast spin, from 8 rad/s until it is below 7. Nothing stronger.
  - **Catch:** a finger stopping a ball faster than 4 rad/s feels one `tap`, at least 50 ms after the last click.
  - **Rest:** one `soft` landing as the ball comes within 2.5° of logo forward, if it rolled at least 120° since it last rested (a nudge ends silently). The last 8° home are without clicks, so it stands alone.
  - **Nothing on the release:** the clicks run straight on.
  - **Tuning:** every number above is in `SPIN_FEEL` (`components/ball/spin-feel.ts`).
- **Code.** The spin is the pose's extra turn (`turnX`…`turnAngle`), stepped on the UI thread (`spin.ts`, `use-ball-spin.ts`); the turns compose as quaternions in `sphere.ts`. Gesture Handler is now set up (`GestureHandlerRootView` in the root layout, its Jest mocks in `src/testing/jest-setup.ts`).

### Spin the ball in the round (2026-12-29)

Owner: "I want to be able to do that on the hole screen as well, the swiping should feel consistent with the other roll animations on this screen and the stroke, hole and next player should take over the manual roll smoothly." Just for fun: nothing in the round depends on it.

- **When.** A finger on the ball resting in the live spot rolls it as on Your name (the same `spin.ts` and `spin-feel.ts`): any direction, the lag, the fling, the settle with the number forward and upright, and the clicks. Not the empty tee, a ball rolling in or out, or a parked one; off with the hole picker open, on Scores, during a hole in one or its coupon, and under another page.
- **The same feel as on Your name (owner, 2026-12-29).** The coast's friction is Your name's too (0.95, `SPIN` in `components/ball/spin.ts`). A heavier ball (1.6), meant to match the dial's own rolls, felt "too sluggish / heavy".
- **The game always takes over,** also with the finger down. From the ball's turn and speed at that moment, the player's roll runs out on whole turns (Your name's glide home) over the time of the game's own roll, which plays on top with its usual timing. The rest of the touch does nothing, and the clicks stop. A stroke goes the way the ball was already spinning, not against it.
- **Not a game roll:** what switches the spin off (the hole picker, Scores) and a hole in one that starts on a coasting ball bring it home in 0.3 s. A placed ball, a changed layout, losing focus and Reduce Motion's jumps clear it at once.
- **The number** still changes only round the back, judged on the ball as it really lies. If the two rolls cancel out and it never faces away, the ball tumbles once more.
- **A touch on the ball never turns the page,** also while a stroke tumbles it (that touch then does nothing). Everywhere else the page swipe is unchanged.

### Results: back and the close warning (step 4.13.4, 2026-12-07)

- **Back on the later steps.** On against par and the leaderboard the header's × becomes a chevron back ("Back") to the step before, the owner's ask (the walkthrough keeps × on every step). It is the same step change as a swipe back or a tap on the bar, so the flyers and the cross-fade are the same. The icons cross-fade with the header's own swap (`HeaderSwap`, now shared in `components/screen/header-swap.tsx`).
- **× asks first.** The walkthrough's × opens "Close without saving?" while the round is not saved. The app has no saving, so ours is the same idea without it: the help sheets' style (caps label, lines, no separate title), "Close results" to go on as × did, "Stay" to close the sheet. The line about the balls shows only while they are out (with them in, closing leaves for Join a round). The words are ours.
- **Home does not ask.** The leaderboard's Home is the plain way on; only × (from the podium, before the other steps are seen) asks. In the walkthrough Home is Save my round, which opens a save sheet; the app has none.
- **"You won’t be able to open these results again"** holds in the app: Return balls has no way back, and leaving for Join lets go of the round. The one exception is a relaunch on Return balls, which comes back on Results (owner, 18 Dec).

### Help sheets and the top-right gap (step 4.13.1 and 4.13.2, 2026-12-07)

- **One help sheet.** Every header ? opens a `HelpSheet`: the shared `Sheet` with a caps label on top (the instruction sheet's `SheetTitle`), then a few `SheetLine`s that explain themselves, and Got it. No separate title under the label (owner, 7 Dec). The words for every screen are the catalogue's `help` section, `src/copy/en.ts`. Your group during the round uses it too, with its walkthrough words and the label added, so every ? looks the same.
- **Pick your ball, Your name and Your group** show the walkthrough's bare ? (the `question` icon), not Join's circled one; the sheet explains the page that shows (`pageHelp`).
- **Not started has Help top right.** The walkthrough hides Fix a score until the round is live, which left the corner empty from Your group (which has a ?) to the round's first putt. Help now holds the place and cross-fades to the pen when the round goes live, using the header's own swap; it stays through the first ball's landing.
- **Sheets cover the header.** The header sits over the content (z 3); the sheet's scrim now goes over it too, as on the boards, so the header's buttons can't be tapped under an open sheet.
- **Opening a help sheet puts the keyboard away** (which sends a name being typed), and Join's camera stops scanning while it is up.

### Join: the camera on request, Back while typing (step 4.13.3, 2026-12-07)

- **The camera is off on arrival**, also once it is allowed (owner, 7 Dec): the window shows the camera-off state ("Enable camera") until it is tapped. The walkthrough always arrives on Camera off and its only way on is that tap; what it does not show is the off state after permission is given. Ours is the same window and words either way; a tap turns the camera on at once when allowed, asks iOS the first time, and opens Settings after a no (coming back allowed then turns it on, as that tap asked for it).
- **It goes off again** when typing starts, when Join is covered (`cameraLive`), and when the app goes to the background (not on "inactive", which iOS's own prompt causes). Back on the window it stays off until tapped again; the walkthrough's board turns it back on after typing, the owner asked for off. The picture fades out over the same 300 ms as it fades in, instead of cutting.
- **Back while typing.** The typing state's top left is the chevron back ("Back", the app's `back` icon, as on Pick your ball), not in the walkthrough, whose way back is the number pad's left key (kept too). Both run the same scan ⇄ type glide. Help stays top right in both states (2026-12-08), and Back cross-fades with the venue's mark in the top left (No Profile, no Save my round).
- **"Type the 4-digit code on your receipt." on one line.** At the board's 16 pt with the scan line's 40 pt sides it needs about 292 pt in Lexend and 303 pt in Area (Tap Ins) but has 295 on the 13 mini, so it wrapped. It now runs out to the screen's 24 pt sides (327 pt) on one line, and shrinks to at most 85% should a font still not fit.

### Haptics in round (2026-12-08)

Subtle but fun (owner). A buzz confirms something seen land on screen, at the moment it lands, and is rare enough to mean something: about one tap per hole for you, more only for a hole in one. Named by intent in `components/motion/haptics.ts` (`roundHaptics`). Nothing plays while Scores, Fix a score or a page is over the round (a hole in one there is missed and plays, with its haptics, on return if still due); under Reduce Motion each fires at once with the jump.

| Event | Haptic | Why |
|---|---|---|
| First ball lands on the tee (round starts) | light impact, as the roll ends | Once per round, every phone: the round is on. Your turn instead if it is your ball. |
| This phone's ball lands in the live spot | medium impact, as the roll in after the tee ends (760 ms after `activeOnTee` turns true) | The one cue worth feeling with the phone in hand: you're up. A turn starts on the tee, so not when you are only named, and not on the highlight. |
| Anyone else's ball rolls into the live spot | soft impact, as the roll in after the tee ends | A small beat for each new player up (owner, 2026-12-08). Nothing while the app waits for a ball. A new hole gets its tick instead when a ball rolls in with it (put down early). |
| A new hole | selection tick, as the nav number rolls in | A detent for a chapter turning. Its first ball is awaited, so its roll in gets its own beat later; your turn wins if your ball comes in with the hole. |
| Hole in one: the ball drops in | medium impact | The plop, with the first ripple. |
| Hole in one: "Hole in one!" pops | success notification | The cheer, with the letters (no drop under Reduce Motion: this only). |
| The coupon lands in the Order tab (Keep playing) | light impact | The ticket is put away, with the dot. None for Order your drink: nothing lands (15 Dec). |
| Strokes, holing out, vs par, the round ending | none | Many times a hole for every player: noise. The player feels their own putt. |
| Fix a score steppers | selection (already there) | Unchanged. |
| Hole picker: each card the rail passes | selection tick, as it becomes the nearest (its colour flips) | Owner, 14 Dec: like a picker wheel, felt on the drag, the coast and a tapped card's glide; at most one per 40 ms. Nothing more on landing. |

The round's haptics are part of the app's one haptics system: see Haptics (below).

### No Profile, no Save my round (owner, 2026-12-08)

- **Never in this app.** The designs' Profile button (Join a round, Return balls) and Results' Save my round (with its sign-in: Apple, Google, email) are dropped for good, not waiting for a backend. M3 is just Share, already built. Results' last button stays "Home"; the close warning says nothing about saving.
- **The venue's mark top left.** Join a round and Return balls had Help top right and nothing on the left. The left now shows a `VenueBadge`: the venue's small mark (its seat-ball mark) inside a circle that looks exactly like the round header buttons (`useRoundButtonLook`: same size, fill and edge), so the header is balanced against the ? and the title stays centred. It is not a button (no press, hidden from VoiceOver: the title says where you are). On Join it cross-fades with Back while typing (`HeaderSwap`).

### A turn starts on the tee (owner, 2026-12-08)

A ball is in play once it is put on the tee, not as soon as the ball before it is done.

- **Waiting.** When the ball in play is done with the hole (holed, or gone on to a later tee), the next unfinished ball in turn order is up, but not in play: the app names it and waits for its `ballAtTee` on that hole. The first ball of every hole waits the same way; the round's first `ballAtTee` starts the round with that ball in play.
- **Another ball.** A different ball put on the tee while the app waits is up and in play at once; the order goes on from it.
- **Put down early.** A ball put on the tee while another ball is in play and not done changes nothing. As soon as that ball is done, the ball put down early is in play, with no waiting in between. With several put down early, the first of them in turn order (after the ball that just finished) goes, not the first put down. A ball put on a later hole's tee while the group is still on an earlier hole is early there too.
- **Stroke fallback.** A ball that strokes is in play from that stroke, put on the tee or not (the tee sensor missed it), and takes over from a ball in play, as before. A ball that has stroked counts as put down.
- A ball already done with the hole put back on its tee takes no turn. `roundEnded` ends every turn. (A ball at the cap counted as done until 18 Dec: The stroke cap counts, nothing is forced.)
- **State.** `activeBall` stays who is up (the name the screen shows, the ranking highlight); `activeOnTee` says whether that ball is in play (true) or awaited (false). `upNext` is the rest of the suggested order. Balls put down early are not exposed: nothing on screen shows them.
- **The screen (step 4.14.2).** While a ball is awaited the live spot is empty: the ball that played rolls off, the up ball waits at next up (out of sight), and the spot shows Round not started's dashed tee circle with the dial's gap round it (timings: Dial choreography). The label names who's up with PLACE YOUR BALL under the name in place of TO PUTT; the highlight is on their row at once (it says who's up, like the name). On the tee the ball rolls in with the dial's 760 ms roll, the tee flashes and goes as on the round's first tee, and the cue cross-fades to TO PUTT as the ball lands. A swap rolls the new ball in and swaps the name; an early ball passes straight on; a hole in one's held turn has its ball in the spot. Details: docs/screens/in-round.md › 6a.
- **Simulator.** Autoplay puts each ball on the tee at its turn, 2–5 s (at 1×) after the ball before it is done, so the wait shows. About 15% of turns another ball than the named one is put down; about 10% the next ball is put down early, after one of the putting ball's strokes. The dev strip's round row is Tee (the up ball, when awaited) or Stroke, Holed, and Other (the ball after the up one: a swap while waiting, an early tee while a ball plays).

### Haptics (owner, 2026-12-08)

One small vocabulary for the whole app, in `components/motion/haptics.ts` (`haptics`). `roundHaptics` (Haptics in round) keeps its names and plays them on these six.

| Name | iOS | Means |
|---|---|---|
| `tick` | selection | A value changed by one step: a stepper, a dial, a page snapping. |
| `soft` | soft impact | Something landed that is about someone else: another player's ball rolls in, a friend joins. |
| `tap` | light impact | Something you did settled, or the round moved on: your ball rises, a fix saved, the coupon put away, saved to Photos. |
| `thud` | medium impact | About you, and it matters: your turn, your ball drops in the cup. |
| `success` | success notification | Peak moments only, about 4–5 a visit: joined, hole in one, winner crowned, round closed. |
| `error` | error notification | Refused: a wrong code, a ball taken, every shake. |

- **Haptics confirm, never decorate** (but for the spun ball, below). None on ordinary buttons, navigation, sheets opening, the bottom nav, Close or Back, or scrolling.
- **On the landing.** Each fires as its motion lands (the ball settles, the card snaps, the block lands), not on the touch or as the event arrives.
- **Never two within 150 ms,** but for the two exceptions below. The module drops a haptic that comes less than 150 ms after the last one played. A `success` or `error` still plays over a quieter one in that window, but never over each other; a dropped one does not hold the window open.
- **An exception: the hole picker's rail** (owner, 2026-12-14). It ticks for each card it passes, like a picker wheel (`railTick`), down to 40 ms apart; faster ones are dropped, not queued. Only the rail uses it.
- **A second exception: the ball spun with a finger,** on Your name and in the live spot of the round (owner, 2026-12-29). A stream of `tick`, `tap` and `soft`, its clicks down to about 90 ms apart (`spinHaptic`; Spin the ball, Feel). It never holds back an ordinary haptic, and keeps quiet for 350 ms after one, so the field's shake and the round's own haptics stay clear. One that reaches JS more than 80 ms late is dropped, so nothing plays on after the ball stops. Only the spun ball uses it.
- **Silent when the app is not in front.** Nothing plays while the app is inactive (covered by iOS: Control Center, a call, a system prompt) or in the background.
- **One home.** Only `haptics.ts` imports `expo-haptics`; ESLint (`no-restricted-imports`) refuses it anywhere else.

| Screen | Moment | Haptic |
|---|---|---|
| Join | A wrong code: the boxes shake | `error` |
| Join | The code is accepted, typed or scanned | `success` |
| Pick your ball | Choosing a ball on the ring | `tick` |
| Pick your ball | Your ball rises | `tap` |
| Pick your ball | The ball was taken by someone else | `error` |
| Your name | No name: the field shakes | `error` |
| Your name | The ball spun with a finger clicks as it turns, faster with its speed (including its coast and settle; not while Continue or Back rolls it home) | `tick`, `tap` on a fast spin |
| Your name | A finger catches the ball spinning fast · the spun ball comes to rest, logo forward | `tap` · `soft` |
| Your group, Group in round | A friend's ball drops into a seat live, as it lands | `soft` |
| In round | First ball lands on the tee · your turn · another player's ball rolls in · a new hole (Haptics in round) | `tap` · `thud` · `soft` · `tick` |
| In round | The ball in the live spot spun with a finger: as on Your name, until the game takes it over | `tick`, `tap`, `soft` |
| Fix a score | A stepper steps | `tick` |
| Fix a score | A step lands back on what the sensors counted (the fix undone, the edited line goes) | `tap` |
| Fix a score | Each card the hole rail passes, by finger, coast or a tapped card's glide (40 ms floor) | `tick` |
| Fix a score | The fix is saved | `tap`, once every fix Done sent has come back ok (nothing on failure: the toast) |
| Hole in one | The ball drops in · "Hole in one!" · Keep playing's coupon lands in the Order tab | `thud` · `success` · `tap` |
| Results | The 3rd and 2nd place blocks land (any place but the winner's) | `soft` each |
| Results | The crown lands on the winner (at once under Reduce Motion) | `success` |
| Results | A step lands: podium, against par, leaderboard (by swipe, segment or button) | `tick` |
| Share | The carousel brings a card home | `tick` |
| Share | Saved to Photos, as the check pops in | `tap` |
| Return balls | The desk closes the round while it shows | `success` |
| Everywhere | Strokes, other players holing, the against-par race while it plays, buttons, sheets, nav | none |

### Dial choreography (owner, 2026-12-08)

The turn's motion round the dial had been tuned piece by piece and did not read as one thing. One set of rules now, applied to every turn; the walkthrough's own motions (the roll, the ring's flash, the label, the highlight, the first tee) are unchanged, and the undesigned wait is built from them. Timelines: docs/screens/in-round.md › 6b.

- **The balls lead.** Every ball rolls 760 ms on `move` (`cubic-bezier(.45,0,.2,1)`, `motion.easing.move`, which the dial now reads instead of its own copy). Nothing else on the dial moves position; everything else fades, trims or glides in place.
- **Who's up is one beat, after the ball that played clears the spot.** 240 ms into the roll the leaving ball has cleared the tee ring (about 250 ms). The name (with its cue) and, while that ball is awaited, the tee and the dial's gap all come in then, over 360 ms on CSS ease-out (`motion.turnLabel`, the walkthrough's label). Before, the tee and gap used 240 ms on a different curve from the name.
- **The tee and its gap are one thing.** They come in together and go together, on one pair of UI-thread values (`useTee`: the tee's fade and the landing flash's progress); the gap is read off them, so it cannot drift from the ring. Before, the ring was a layout animation and the gap a separate timing with the same token, and the gap shut during the ball's roll in, running the line through the ring just before it flashed.
- **The landing is the beat everything reacts to.** At 760 ms: the haptic (unchanged), the cue's TO PUTT starts in (its PLACE YOUR BALL starts out 80 ms before), and the ring's flash, which holds until the ball is nearly in, peaks just after (the walkthrough's 1226 ms flash). The gap shuts with the ring's fade out (858 → 1226 ms, the same curve), so the line closes in round the ball as the tee goes. Before, the cue swapped as the ball started rolling.
- **The highlight and the row fades start with the pass** (the walkthrough's), so the list says who's up while the dial is still moving; the name follows on the beat.
- **Interruptible from what shows.** A tee coming back fades from whatever is visible (a flash cut short, a fade out cut short); a ball put down mid fade in lets the fade finish under the flash; the tee going with no ball landing fades out over 200 ms (`motion.tee.out`) with the gap, instead of vanishing.
- **Reduce Motion:** the balls jump; the tee and its gap fade in at once (200 ms) and fade out as the ball jumps in (200 ms, no flash); the cue cross-fades at once; the label appears at once (as before).
- **Hole in one:** unchanged. The dial line fades out as the hole opens and back at the pass (300 ms), then the tee and gap come in on the next turn's beat as on any turn.

### Keyboard (2026-12-08)

`react-native-keyboard-controller` replaces Reanimated's deprecated `useAnimatedKeyboard`, which guessed the keyboard's place from a fixed curve; the library reads the real keyboard each frame (`useKeyboardHeight`). On Your name the lift is spread over the keyboard's whole way: following its edge, the field stood still for most of it (about 291 of 336 pt on the 13 mini) and was then shoved up. The resting places are unchanged. Your group still follows the edge.

### Scores page and hole picker (10 Dec design, built 14 Dec)

The designer's 10 Dec boards and the owner's 14 Dec decisions (design brief › A and B). The rail itself: docs/screens/fix-score.md.

- **Scores is its own page in a round.** The nav's right tab is Scores (Lucide `list-ordered`); it glides Scores in from the right with the app's sideways glide (`SideGlideView`, now shared in `components/motion`, as Order's two layers) and the hole glides away left. The nav's centre always goes back to the hole. On Scores the Scores tab is lit and the centre dims (the cup's number and collar; The nav's centre, below). The title and ring no longer roll the two in place.
- **No Stats in a round.** Before the round starts the right slot keeps the Stats icon and cross-fades to Scores as the round starts; that Stats tab opens Course stats since 15 Dec (Stats before the round starts, below). Order over a started round has the same Scores tab: Scores shown or not lives in `navigation/round-page.ts`, outside the round screen, so Order's tab can set it as Order closes.
- **Scores' header.** The title is "Scores", or "vs par" while vs par is on; no chevron, not a button. The vs par toggle (`HeaderToggle`, Lucide `diff`) takes the pen's place with the header's own swap (out 200, in 280 after 60) rather than the board's 100 / 180-after-80 fades, so every header button swap in the app keeps one timing.
- **vs par on Scores.** A finished tile shows strokes − par and is heated on the same five fills by it (−2 or better the brightest, +2 and worse the darkest); a live tile keeps its count. The logic is `heatOf` in `scores-view.ts`; the tiles' fills cross-fade (a Reanimated CSS transition, 200 ms) and the grid does not fade. VoiceOver reads a row's vs par ("Blue 1 under par").
- **A played row opens the hole picker.** A tap on the row of a hole played or being played goes back to the hole with the picker open on that hole (`fix.start({ hole, fromScores: true })`); the picker's parts swap without motion there, as the hole view glides in whole. Rows of holes not reached, and every row after the round, take no tap.
- **The header on the hole.** "Hole N ⌄" and the pen open the hole picker. While it is open the title follows the centred hole, the chevron turns over (280 ms) and a white ✓ takes the pen's place. The ‹ › stepper in the title (and `ScreenHeader`'s stepper support) is gone. ✓, the title, the ring, the Scores tab and Order all close it and send. The title shows its chevron and takes a tap from when the round is live, with the pen.
- **Cancel and Order (owner, 14 Dec).** While the picker is open an × ("Close without saving") takes Your group's place with the header swap: it closes and sends nothing (`fix.cancel`), silent, as no haptic marks a dismiss; the steppers fade out holding the draft, as on ✓. Order works while the picker is open: it saves first, as ✓, then opens Order; the picker stays closed when Order goes. Results still waits: Order covers the round (260 ms) before Results' 900 ms wait is up.
- **Bigger steppers while fixing (owner, 14 Dec).** The list's rows grow from 44 to 52 while the picker is open (300 ms, `out`, with the rail), as far as the rail keeps its cards and caption (the 13 mini with six players: 51; a phone with no room: 44); the stepper is a 44 circle in a 52 button, an 18 icon, the count 34 wide.
- **The caption** on the hole being played is "**Swipe** back to fix an earlier hole." ("Playing now." went: the Now card says it); on hole 1 just "Fix a score with − and +."
- **No undo in the picker (owner, 14 Dec).** The board's "Back to n" ↺ chip and its caption "Tap ↺ to put a score back." are gone: they did not fit beside the bigger steppers, and they were not needed. Stepping back with − / + to the game's count already means nothing is sent for that hole (`fixesToSend` drops a draft equal to the game), and the × drops every change. A changed hole keeps the caption it had ("Fix a score with − and +." on an earlier hole), so stepping never cross-fades the caption; the dot on its rail card marks it.
- **Unchanged rules.** A hole in one's moment plays on the hole view only (missed while Scores shows or the picker is open, and played on return if still due). Over the coupon the pen and the title are Keep playing, so the picker never opens behind it. Results waits while the picker is open. No new haptics.
- **Fixed-score dot kept** (was OPEN): the 10 Dec boards keep it on Scores' tiles and add it to the rail's cards (a hole with any fixed score); the list hides it only while the rail is open.

### Stats (owner's decisions 14 Dec, built 14 Dec)

Design brief › C. Spec: docs/screens/stats.md.

- **Outside a round only.** Stats opens from Join's nav and after the round from Return balls' nav; in a round the right tab is Scores (before the round starts it is Stats again since 15 Dec: below). It is a route that glides in from the right (`glideStackOptions`), with the nav of the screen it came from, Stats lit, and the centre as the way back.
- **Course stats only.** The title is not a switch; there is no Hole stats and no 18-hole strip (they belong to the hole being played).
- **The data is generated** until a backend has the venue's history (OPEN: Stats data): a venue's finished rounds per day for 30 days, seeded by venue and date, so a relaunch shows the same numbers. This phone's own finished rounds are added: kept on the phone when a round ends (`src/stats/stats-store.ts`, fed from `round/app-round.ts`), because the round store forgets the round once the phone leaves it for Join. Your group is the phone's last finished round at the venue.
- **Ranking.** One entry per player's round, by vs par; ties share a place, shown once (a dot on the line after; since 2026-12-15 the number on every tied row, see Course stats per course); on the same score your group comes first, then the earlier round, then player order. The best five others are shown, then your group at its places, with dashed stretches for the rest. The crown goes on the first place-1 row only (the walkthrough's rule; since 2026-12-15 on every 1st place).
- **Formats.** avg vs par to one decimal with a real minus and no signed zero ("0.0"); a round's vs par "−2", "0", "+4" (the board's, not the round's "E"); counts "1,284", from 10 000 "12.3k".
- **Shared parts.** The period switch is `SegmentedTabs` in `components/` (Order's category tabs, made generic; Order still has its own copy until it moves over). The crown moved from Results to `components/crown/`. The header follows Order's arrangement (Help right).
- **Motion and haptics.** Counts up from 0 on open (900 ms from 80 ms, ease-out quart), 450 ms between periods; the thumb slides 300 ms; the rail settles on a period change (0.3 → 1, 6 px, 260 ms). Reduce Motion: values just change. One `tick` when the thumb lands on a new period; nothing on open, nav or scroll.

### The nav's centre: the cup (owner, 14 Dec, after a prototype round)

"Dish refined". The centre of every nav is a soft golf cup seen from above, sunk into the ground, with its glyph in it: the hole number in a round, a + on Join, the flag on Return balls. Built as `NavCup` (`components/nav/nav-cup.tsx`); tokens `layout.navCup`, `motion.navPress`.

- **The cup.** An 88 square touch area in both navs (the round's nav stays 72 tall, Join's 76; the square overhangs). The dish: a circle of radius 34, a black radial gradient centred with its focal point 62% down (stops 0 / .5 / .75 / .9 / 1 at .13 / .16 / .22 / .31 / .42), so its top inner edge is darkest. The collar: a white band from radius 34 to 38 (.075 at 34, .06 at 35.5, 0 at 38), nothing inside the dish. No glow, no progress ring: the dashed ring before the round and its closing dashes are gone; before the round the cup shows 1 and is not a button.
- **The number.** Unbounded 500 at 22 (was 20), −0.5 tracking, white, still rolling to the next hole inside the dish (460 ms). Centred by `centredNumberStyle` and the per-number `OPTICAL` table, re-derived for 22: each number's ink centred from the font file (Unbounded 500's tabular digits sit up to 0.46 off their advance box), then the walkthrough's optical nudges scaled to 22 with their vertical part halved, as the prototype re-measured the "7" (0.5 left, 0.75 down from its ink centre). Net from the advance-centred number: 7 is −0.25, +0.75; 18 is −1.5, +0.25. Tap Ins' digits stay geometric.
- **Join's +:** 14 arms, stroke 1.85, round caps. **Return balls' flag:** the 22 flag icon in the dish (the prototype had no round-over state; its ring went with the others).
- **Dimmed** (Order, Scores or Stats open): the glyph at 55%, the collar at 50%; the dish stays. The side tab and the centre cross-fade together, 180 ms CSS ease-out (was 200).
- **Press: a hole doesn't shrink.** The centre no longer scales: a second, deeper dish (each stop × 1.25 + 0.02, at most .62, focal point 70%) fades in over the resting one, and the glyph sinks 1 and dims to 85%. In 90 ms, out 200 ms, CSS ease-out, no bounce. Two stacked SVG layers, the deeper one's opacity animated; no gradient stop is animated. A side tab's icon dips (scale .96, 70%) on the same timing; the tab itself never scales. Reduce Motion: opacity only.
- **The row is 8 higher** (`layout.navLift`) in every nav, in a round too; the round's geometry (`useNavBottom`), Join, Order, Stats and Return balls measure from the lifted nav. The side icons are unchanged (the prototype's new icons were not taken). No new haptics.

### PAR: Pick your course (14 Dec brief, built 14 Dec)

Docs/screens/pick-course.md.

- **PAR only, between Join and Pick your ball.** A venue with two or more `courses` (only PAR) gets the step; Join goes to it (and a resumed or dev-joined round has it pushed under Pick your ball). Back leaves the round to Join, as Pick your ball's Back did; Pick your ball's Back now goes back to it (`course-flow.ts`).
- **The course's look for the app.** The course's colours and grounds replace the venue's (`withCourse`, applied in the root layout before the theme), so every screen, sheet, button and the nav's cup follow it; PAR's own colours are Fern's until a pick. The pick is kept on the phone (AsyncStorage `venue.course`) and the splash waits for it, so a relaunch opens on the right ground. Which course a round plays: the next entry.
- **A native pager.** A horizontal `Animated.ScrollView` (`snapToInterval` 300, deceleration `fast`) feeds one scroll value that drives everything on the UI thread: islands, text, tiles, the button's label, dots, the two stacked grounds and the header buttons' tint (`interpolateColor`). The brief's critically damped spring is the native snap's deceleration, which keeps the flick.
- **Haptics:** one `tick` as a new course comes to rest in the centre (the Share carousel's rule); none on Play, Back or the scroll.
- **New tokens:** `factLabel` (body 400 13/16) and `factValue` (display 600 20/24) for the tiles; the course name and line reuse `TitleBlock`.

### PAR: the course follows the tee (owner, 14 Dec)

"The join code doesn't decide the course. Picking the course is more just for the user: if they walk to the other course, it just updates to that course automatically. So really it's decided when they place their ball. Not locked."

- **The tee decides, never locked.** Sensor events carry their course (`course` on `ballAtTee`, `stroke`, `ballHoled`; the round carries the venue's `courses`). The course in play is the course of the last tee a ball landed on (`courseInPlay`); a tee after `roundEnded` no longer moves it. Its holes and pars score the round, and the app's ground and colours follow it (`groundCourse`: the round's course while in one, the pick outside).
- **The pick is a preview.** Pick your course sets the ground, the tiles and the round's course until a ball lands on a tee (`startingOn`). When a tee moves the round to the other course, the saved pick follows, so Pick your course opens on it next time in that round (`round/follow-course.ts`; since 2026-12-21 a new round starts on the default course, below).
- **Each course keeps its own card** (confirmed by the owner, 18 Dec). A fix goes on the card in play. A coupon earned on either course stays given. The round screen stays mounted (keyed by its balls); the score field is fetched for the course in play.
- **The switch:** every ground cross-fades to the new course's over 700 ms (CSS ease, `motion.ground`; also under Reduce Motion, as a fade); the other theme colours change at once. Mid-round (the round had started) the round screen's toast says "Playing Slate now". No haptic of its own: the tee landing already has one.
- **Simulator:** it gets the venue's courses (`roundCourses`; Slate's pars are sample: 3 3 2 4 3 3 4 2 3 / 3 4 3 2 4 3 3 4 3, par 56) and tags a sensor event sent without a course with the course the group is on (the phone's pick until a tee). Dev strip on the round and the panel's Sensors · turn: "Fern tee / Slate tee" puts the up ball of that course's card on its tee (the first ball on tee 1 of a card not started).
- **Fern has 9 holes, Slate 18 (owner, 2026-12-18).** Fern's pars are sample: 2 3 2 3 4 2 3 3 2, par 24. The simulator plays the course the group tees off on (the pick until the first tee), to that course's last hole; the dev strip's 9 / 18 still cuts both courses to at most that many holes.

### Round not started looks like a tee wait (owner, 14 Dec)

The screen before the first ball reads as the wait between turns (docs/screens/in-round.md › 1 and 3).

- **"Who's first?"** The empty live spot shows the tee (as before), and under it the turn's label in its place and styles: "Who's first?" in the name's (display 700 32/36), "PLACE YOUR BALL / IN THE WHITE CIRCLE" in the cue's caps (`cue`). The cue takes two balanced lines: on one, its tracked caps measure 320 of the 327 a 375-wide phone leaves. No new text style. VoiceOver: "Who's first? Place your ball in the white circle." The sentence under the tee and its tokens went.
- **The first landing is a turn's landing.** The ball rolls on from next up, the tee flashes with the roll (`start.roll` in, as the dial's), "Who's first?" goes 240 ms before the name comes in with TO PUTT, as a turn's name does. The phase's own flash state went: the landing phase drives the tee.
- **Help moved to the header's ?.** The (i) on the tee is gone; the ? top right (in the pen's place until the round is live) opens the instruction video sheet. The round's `HelpSheet` and its copy are gone: one help sheet for the round. Its pen line was not folded in: the sheet is about the first ball, and the pen takes the ?'s place once the round is live.

### Stats before the round starts (owner, 2026-12-15)

On Round not started ("Who's first?") the owner wants to look at Course stats while the group waits.

- **The right tab is Stats until the first stroke.** It opens the same Stats page as Join's (Course stats only), pushed over the round like Your group (`useRoundCover`), so the round stays mounted and a hole in one or the start meanwhile is handled as under any page. Once the round has started the tab is Scores, as before.
- **Stats' nav is the round's.** The cup with the hole number, dimmed, leads back to the round; Stats is lit and stays Stats even if the round starts meanwhile; Order opens over it as anywhere. The centre of a page over a screen (Order, Stats) comes from one place (`navigation/page-centre.ts`), so Stats no longer needs `?from=`.

### Page swaps: the nav holds still (owner, 2026-12-15)

Outside a round, Join → Stats and Join → Order moved the nav with Join's content; in a round it holds still and only the content glides.

- **Every screen's nav sits outside its gliding content**, as the round's always did: Join's nav came out of its `GlideView` (the number pad still comes up over it). Between screens with the same nav (Join, Stats, Order, Return balls; the round, Stats and Order over it) the native cross-fade lays the new nav exactly over the old one, so only the lit tab and the cup's dim change. Pages without a nav (Pick your course, Pick your ball, Your group) take or bring the nav with the stack's cross-fade, as before.
- **The centre always leads to the hole.** Scores shows only from the right tab. Order's and Stats' centre put the hole back (`setScoresShown(false)`); while a page covers the round, its hole ⇄ Scores swap jumps (`SideGlideView`'s `hidden`), so the round glides back in whole rather than sliding twice.
- **Order's tabs out at the sides, outside a round (owner, 15 Dec, again after the above):** not the glide. Order's page is built once and kept, so its nav turns from the round's row (centre column 140 wide) into Join's (three equal cells) in place. Yoga keeps a flex basis a node already holds, and Fabric's re-render does not clear it, so the centre cell stayed 140 at its base and grew from there: Order's side tabs stood about 23 pt further out than Join's (centres 55 and 320 instead of 78.5 and 296.5), and cross-faded outwards as Order came in. The nav's centre is now always a width (a third outside a round, 140 in one), which Yoga reads again on every pass. `order-nav.test.tsx` lays the row out as Yoga does and locks it.

### Order your drink goes straight to Order (owner, 2026-12-15)

After the phone check, "It shouldn't show the coupon flying away here, just go to the order page with the coupon there." The walkthrough dropped the ticket into the Order tab, opened Order as it landed, and the ticket landed again under Order's title.

- **Order opens on the tap**, on Drinks, the ticket already at rest under the title (`couponLanding.finish()` before `openOrder`). The moment leaves under it: the buttons and letters go as for Keep playing, the ticket fades where it is over 0.22 s (`couponAt`'s `ordered`), the dim lifts, and the round's content glides out as for any Order. The round's nav stays away through it (step `ordered`), since Order's own nav fades in over it, and is put back at once once Order covers the round.
- **No haptic.** Nothing lands: the coupon's put-away tap stays Keep playing's, as its ticket lands in the tab. Opening a page is not confirmed with a buzz.
- **Keep playing is unchanged**: the ticket still drops into the Order tab, and Order shows it landing the first time it opens on that coupon.

### Stats from Order (2026-12-15)

Order's Stats tab did nothing. It now closes Order and the screen under it opens Stats as its own Stats tab would (Join, Return balls; the round before it starts, over the round). That screen's content stays out until Stats goes, so it does not glide back in under Stats. On Order over Stats it just closes Order. A table link's Order, which covered no screen, opens Stats from the screen showing.

### The simpler coupon in Order (owner, 2026-12-15)

From the coupon prototypes the owner picked Card: the two-line ticket, in the menu cards' voice.

- **Two lines, not three.** "Free drink" (the cards' name, 16/21 semibold) over "Any drink, on the house" (the cards' detail, 13/18 muted), which becomes "On your <drink>" once a drink uses the coupon. The caps "On the house" and the 18 bold title are gone.
- **Smaller paper.** 76 high (was 96), a 64 stub with a 32 cup (was 76 and 41), a 24 dashed circle (was 28) that fills with a check. The rhythm holds: 20 under the title, the tabs 32 under the coupon; the sticky tabs follow the ticket's height through `TICKET_ROOM`.
- **Unchanged:** the landing, the line's swap, the accessibility labels, the tear line and notches (`TicketPaper`). The hole-in-one coupon keeps its own ticket.

### The moment's coupon is the Card ticket at Hero size (owner, 2026-12-15)

From the hole-in-one coupon prototypes the owner picked Hero: Order's two-line Card, grown for the celebration, so the ticket that lands is the one Order shows.

- **One ticket, two sizes.** `TicketFace` (`screens/order/coupon-ticket.tsx`) draws the Card at a `TicketSize`: Order's `ticketLayout` (76 high, 64 stub, 32 cup, 24 mark, radius 20, the cards' name 16/21) or the moment's `holeInOneLayout.coupon` (104 high, 76 stub, 40 cup, 28 mark, radius 24, "Free drink" in the moment's display 26/30, the line 4 under it). The shadow, the mark's inset and the words' gaps are the same at both sizes (`ticketParts`). Both are as wide as Order's (`useTicketWidth`: the screen less its insets); Order's ticket is unchanged to the pixel.
- **The same copy as Order's** ("Free drink" / "Any drink, on the house", VoiceOver "Free drink, any drink, on the house", from `ticketView`). The three-line ticket (the "ON THE HOUSE" caps, "Use it today", the drawn glass) and its `couponCaps` style are gone.
- **The line under it drops "On the house."** The ticket already says it, so it reads "Order it now, or later from the Order tab."
- **Unchanged:** the rise, the clip in the hole, the single sheen pass as it lands (its travel now follows the ticket's width, so it always leaves past the right edge), the timings, the haptics, Keep playing's drop into the Order tab (to 9% about its centre: about 31 × 9 as it fades), and Order your drink opening Order with the ticket in place.

### No caps cue under the name (owner, 2026-12-15)

From the round cue prototypes the owner picked Soft. "TO PUTT" and "PLACE YOUR BALL" in tracked caps went.

- **In play, only the name** (display 700 32/36). Whose ball is in the spot needs no line.
- **Waiting for the ball, "Place your ball"** in sentence case 8 under the name, in the app's subtext style (`body`, 16/22, secondary), as under "Who's first?". No new text style.
- **The line's room stays**, so the name never moves as it comes and goes. It fades out on the landing with the old cue's timing (`labelSwap`, from 680 ms); Reduce Motion fades it at once.
- **VoiceOver unchanged:** the label stays hidden and the live spot says it ("Name to putt, N strokes on hole H" / "Name is up: place the ball in the white circle").

### Order's pill leaves out the tax (owner, 2026-12-15)

View order / Add to tab shows the order before tax with the coupon taken off ("Free" for $0). The tax shows from Your order on, where the button and the Total row carry the full total.

### An edited score is marked (owner, 2026-12-15)

After prototyping in the hole picker, a score away from what the sensors counted gets a short line under it; the counted number itself is the stop. Spec: docs/screens/fix-score.md › The list, Stepping.

- **The line marks the edit, not the count.** 10 × 2, radius 1, the text colour at 50%, centred 17 under the count's middle, clear of − and +. It shows while the stepper's number differs from the sensors' count, whether the fix is a draft here or was sent before (by any phone); an unedited row shows nothing. It draws in fading and widening from 40% (180 ms, `out`) and fades back (140 ms, CSS ease-out); Reduce Motion only fades it. Only this phone's steps animate it.
- **The count kept beside the fix.** `HoleScore.sensed` is what the sensors counted, kept beside `strokes` (which a `scoreFixed` overwrites); strokes after a fix on the hole being played add to both.
- **Stepping back is a `tap`.** A step that lands on the sensed count plays `tap` instead of `tick`, so you feel the fix come undone as the line goes; every other step stays a `tick`. The 150 ms gap still applies.
- **VoiceOver** says ", changed" whenever the line shows (before, only for a draft not sent yet).
- **Not taken from the prototypes:** absorbing the next press after the stop, and a "Counted" word under the number.

### Platforms: an iOS App Clip, and a web app for everyone else (owner, 2026-12-15)

Guests open the round from a link or QR. On iPhone that opens an App Clip (no App Store download); where an App Clip can't open (Android, older iPhones), the same link opens the web app. One codebase serves both: iOS (Expo, with the App Clip as a target) and web (Expo web). The front end is the production app, not a demo; text is written for translation later (English first). Everything is in the App Clip, Order and Stats included (owner: dropping even Stats is not wanted).

### Copy and formats (2026-12-15)

Every user-facing word is in one typed catalogue, `src/copy/en.ts`, by area (`common`, `nav`, `error`, `help`, `group`, `scores`, then one section per screen as each screen moves in). Code reads it through `t()` (views, plain functions) or `useCopy()` (components); both return the catalogue of `LOCALE.language` (`src/format/locale.ts`, `en` / `en-US` today). Interpolation is plain functions (`backToRound(hole)`); plurals and ordinals go through `pluralsOf(rules)` (`src/copy/plural.ts`) with `#` for the number. No i18next or ICU message library: a typed object catches a missing key or a wrong argument at typecheck (`nl.ts` would be typed `Copy`), costs the App Clip nothing, and the words stay greppable. Plural and ordinal rules are written per language from CLDR rather than read from `Intl.PluralRules`, which Hermes does not implement. Money, numbers, vs par and times go through `src/format/`, built on `Intl.NumberFormat` and `Intl.DateTimeFormat` (in Hermes on iOS and on the web; only `style: 'currency'`, fraction digits, grouping and `hour`/`minute` are used), in the app's locale and the venue's `currency` (ISO 4217, USD for all three venues). Output is unchanged in English, except money from $1,000 up now has its thousands comma. Shared components read the catalogue for generic words (Help, Got it, Close, Try again, the nav's labels); words for one screen come from that screen. Lint warns on JSX text and string label props in screens and components until the per-screen moves bring it to zero; it then becomes an error.

### How a receipt QR opens the round (owner, 2026-12-15)

The receipt's QR is a link on our domain carrying the round code (e.g. `/j/1234`). Scanned on any phone it opens the web app on that round. On an iPhone with iOS 17+ the page shows Apple's App Clip banner, and one tap opens the App Clip with the same link, so the code comes along and nobody types it. The clip is iOS 17+ only, which allows up to 100 MB (the 15 MB limit for direct scans is out of reach with the whole app inside). Venue signs may use Apple's App Clip demo link, which carries no code; the clip then asks to scan the receipt or type the code. To verify on a device with TestFlight: what the Camera does with our link while the clip is over 15 MB.

### Web targets modern phones (owner, 2026-12-15)

The web app is built and tuned for reasonably modern phones; no simplified mode for low-end Android for now. Load time still matters (static splash, a first screen that doesn't wait on CanvasKit, lighter fonts and images).

### The Ring nav (owner, 2026-12-15, after the bottom-nav prototypes)

The owner picked Ring: Ink's bare side icons and a centre with no fill, a white ring. It replaces the cup (14 Dec, above: The nav's centre), whose `NavCup` and `layout.navCup` are gone. Built in `components/nav/` (`bottom-nav.tsx`, `nav-centre.tsx`, `nav-number.tsx`); tokens `layout.nav`, `motion.navRing`, `motion.navDot`.

- **One nav geometry, in and out of a round.** 72 tall (every tab a 72 square touch area), three equal columns (the centre is a width, a third, for Yoga's sake: Order's tabs, above), `max(safe area bottom, 16) + 8` above the screen's bottom. On a phone with a home bar it is where the round's always was (42 up on 375 × 812), and its top stands where Join's did (114 up), so no screen's content moved; in a round the side tabs stand at the thirds (centres 78.5 and 296.5 on 375, were 70.75 and 304.25). Join's old 76 row, the round's 140 centre column and its 56 tabs are gone. Without a home bar (web, SE) the round's nav now keeps 24 off the edge like the others.
- **Sides.** Lucide 24 at stroke 2, 60% unlit, full white lit, a 4 dot 2 under the icon's box (Lucide's ink ends 3 inside it, so it reads 5 under the icon). The dot fades in and grows from 50% with the tab (180 ms CSS ease-out); Reduce Motion: fade only. Pressed: the icon dips to 96% and 70% (90 ms in, 200 out). The coupon dot: 8, full white, its centre 14 up and right of the Order icon's, popping in as before.
- **The centre.** A 58 white ring (no fill, no track; 1.5 rounded to whole device pixels: 1.5 at @2x, 5/3 at @3x, where 4.5 px would draw soft), full white when its page shows and 40% when a side page is open; its glyph full and 60% (the side icons' dim: one unlit opacity for every glyph). The glyphs are drawn at the side icons' weight: Join's + is Lucide's (14 arms, stroke 2, in a 24 box), Return balls' flag the 24 flag icon, the hole number display 500 22 (16.5 cap height, about the icons' 18 of ink; kept at 22 for two digits too, about 29 wide in the ring's 52 at that height, so the number never changes size as it rolls from 9 to 10). Faces cross-fade (the shared fade swap). The number rolls to the next hole inside the ring, clipped by its inner edge (460 ms); Reduce Motion: a 200 ms fade. Pressed: the ring and glyph shrink to 95% (`press.round`); Reduce Motion: they dip to 70% instead.
- **The progress ring is back (owner, 2026-12-15, superseding the 14 Dec removal), a second ring round the centre's as in the prototype.** A first build merged it into the centre's ring (that ring as the track); the owner preferred the prototype's two rings, so that is gone. In a round, a 70 ring (outer edge) on the same centre as the 58, at the same stroke, so their strokes stand 6 apart (4.5 clear at @2x) and it ends 1 inside the 72 touch square. A white 14% track, and over it the holes played (hole − 1 of the holes) in white 75%, from 12 o'clock, clockwise. The centre's ring stays the hero (full white, no track styling): the outer one is a quieter halo by opacity alone, the same weight so the pair reads as one object. Round caps, like the glyphs' lines; the caps are counted in the arc, so its ends span the holes played, its first cap's edge sits at 12 o'clock, and on hole 1 only the track shows (no dot). It grows when a hole is done (300 ms, `out`); Reduce Motion: it jumps. With a side page open both rings dim by the same factor (to 40%: ring 40%, played 30%, track about 6%), so the halo stays quieter than the ring. Join has no progress ring (only the ring with its +). After the round it is closed, every hole played: the last hole's arc closes it as the round ends, instead of the count vanishing just as it completes. It fades in and out with the glyphs (the shared fade swap) when a page's centre changes kind.  Tokens: `layout.nav.progress`.
- **Unchanged:** the labels and roles (a tab list; Order, Join a round / Back to the round, hole N / the round's label, Scores, Stats, "free coupon waiting"), the selected states, which tab shows when, the centre leading back to the hole, the bottom fades under the nav (the glyphs' band is already clear of content), no haptics on the nav.

### Cards for the visit only (owner, 2026-12-15)

Guests have no accounts, and a card is not kept for a later visit. A guest adds a card once and it is kept for this visit only, so later orders don't ask for it again.

- **No cards on file.** `OrderService` has no `cards()`; Order starts with none. With no card the tile reads "Open a tab on / Add a card", and Open tab opens the cards sheet straight on Add a card (its Back closes the sheet, as there is nothing to pick). Dev panel › Order: "Add a test card".
- **The visit ends when the tab is paid.** Closing the tab drops the cards (and the saved copy), so they last across orders and relaunches until then. Clear order data in the dev panel drops them too. A visit never paid on the phone (staff close the tab) ends with the day: cards saved over 12 hours ago are let go on the next launch, like the table.
- **Add a card says** "Kept for this visit only."

### Course stats per course (owner, 2026-12-15)

"I should be able to swap which course I want to see." At a venue with several courses (PAR) Stats shows one course at a time. Spec: docs/screens/stats.md.

- **Data.** A finished round carries its course (`FinishedRound.courseId`, none at one-course venues): this phone's from the course the round ended on, the generated history per course (`StatsServiceSetup.courses`). `courseStats` filters by course; your group shows on its own course only.
- **The switch.** (Replaced the same day: the title switches course, below.) A small capsule under the header, not the title (the owner keeps the title plain) and not a second white-thumb control (too loud next to the period's). It opens on the ground's course, keeps a pick for the visit while the ground stays put, and never changes the phone's pick or the ground. Same motion and haptic as the period: numbers count over, the rail settles, one `tick` on landing.
- **The title switches course (owner, 2026-12-15, after the phone check).** "The top label can be a chevron again." The capsule is gone: the title is the course shown with the app's title chevron, and the title and the venue's mark open a course picker (a plain sheet behind one seam, `CoursePicker`, while its look was prototyped; since: Course picker is an anchored menu). Picking closes it, the numbers count over, the rail settles; one `tick` on the pick. One-course venues keep the plain "Course stats".
- **The rail ends at the nav (owner, 2026-12-15).** "You can scroll down too far under the leaderboard." The content ended 114 above the nav and the fade reached 174 up, so a short page still scrolled and a long one ended in empty ground. Now the rail ends 32 above the nav and the fade ends there too: scrolled to the end the last row is clear, and a page that fits does not scroll.
- **The leaderboard opens (owner, 2026-12-15).** "I should be able to extend the leaderboard and see more of it." Every dashed stretch is a button (a small chevron after "+N"): a tap shows its next 10 players in place, growing in (320 ms, out curve; a fade under Reduce Motion); the rest stays a stretch, so you can keep going, and your group keeps its places. No haptic: nothing is confirmed. Closed again on another course or period. Chosen over a "Show more" row at the end because the gaps are where the hidden players are, including those between the top five and your group.
- **Ties show their place; every 1st place is crowned (owner, 2026-12-15).** "I do not like how players sharing a score get the dot instead of just the same rank." Tied rows each show the shared number (your group's in its pill; the tie node is gone) and VoiceOver says "tied"; everyone placed 1st wears the crown. Results already does this (Ties share the podium).
- **A place is never cut short (owner, 2026-12-15).** The phone showed "1…" in a pill: the place was laid out inside the 30-wide rail column. Each place is now measured in a wider stage, and the column grows to the widest place shown, numbers and pills alike.
- **Polish from a worst-case pass.** Values too wide for their third shrink to fit about their baseline; a place is never shortened and its pill may grow the rail column; " (you)" is never cut off; no average shows "–", not "0.0"; "1 round", "1 ace"; VoiceOver says counts in full and "strokes over par"; Dynamic Type capped at 130% on the rail's words; `/stats` goes back to Join where Stats is off; it opens on the first period with rounds (OPEN: Stats opening period).

### Course picker is an anchored menu (owner, 2026-12-15)

From the Stats course picker prototypes (Sheet, Menu, Islands, Inline) the owner picked Menu, and asked for a clearer top-left icon. Spec: docs/screens/stats.md › Course menu.

- **A small card under what opened it,** not a sheet: under the title it hangs centred, under the left button at the screen edge; it grows from right under the trigger (0.96 → 1 and a fade, 180 ms in, 140 ms out, `out` curve). Reduce Motion fades only. It sits over the header and the nav, with no scrim.
- **Modal, no scroll behind:** any touch outside closes it on touch-down and goes no further, so the stats never scroll under the open menu and nothing behind takes the tap. Closing on scroll was dropped: a drag would close it and move the page in one go.
- **Closes on** a pick, a touch outside, Android's back, Escape (web) and VoiceOver's escape gesture. Browser back on web is not caught, as for the app's sheets: an extra history entry would fight expo-router's.
- **One `tick`** on picking another course; none on opening, closing or picking the one shown.
- **VoiceOver:** a radio group "Courses", rows read "Slate, 18 holes, par 56", selected; focus goes to the shown course on open and back to what opened it on close; the title and the button say expanded while it is open.
- **Change course is a course mark** (Lucide `land-plot`, a flag on its ground; owner, 15 Dec, replacing a signpost): it says "a course", not a hole or any swap; the title's chevron carries "change". Drawn at the `?` button's weight (stroke 2.2, 20 in the 44 circle). Single-course venues keep the venue's mark, not a button.
- **Generic part:** none yet; the anchored card stays in `screens/stats/` until a second screen needs one.

### When the connection drops (2026-12-15)

Guests play on patchy venue wifi and 4G, so a lost connection is ordinary, not an error. The app keeps what it last had, says so once and quietly, and never lets something look done that was not.

- **Detecting it.** No new native dependency (NetInfo would add one to the App Clip): the round's live connection (`RoundSession` reports `reconnecting`) and failed calls tell the app. The session retries on its own with backoff (`round/backoff.ts`: 1, 2, 4, 8 s up to 15 s, each between half and all of its step so a venue's phones don't return together); once back, the events missed arrive before `connected`. On web the fake backend also follows the browser's `online`/`offline` events.
- **In a round** the screen stays as last seen. After 1.5 s of reconnecting (a blip shows nothing) a toast-style "Reconnecting…" hangs under the header until it is back; VoiceOver hears "Reconnecting" and "Back online" once each. No haptic: a connection change confirms nothing. Back online, the round jumps to where it is: no haptic or hole in one moment for what was missed (`useCatchingUp`).
- **Sends while reconnecting are turned down at once, not queued.** The screen shows only what the round confirmed, so a queued fix would look lost; and sent late it could overwrite a fix another phone made meanwhile. A fixed score says "No connection. The fixed score was not saved."; a name, a ball pick and the coupon use their existing unreachable toasts.
- **A relaunch out of reach** lands on Join, as before, and the saved round is retried in the background with the same backoff; once in, the app goes back to the round as a resume does. A join typed by hand is not retried.
- **Join** keeps a typed code the round could not be reached with, with Try again under the message (a wrong code still shakes and clears). Since 2026-12-29 a scanned or linked one too (Worst-case pass: join, pick, stats).
- **Order:** a menu already in stays to browse; one that never came shows "Couldn't load the menu." with Try again, and is tried again each time Order opens. Placing or paying offline is the existing No connection note; nothing is charged and nothing looks paid.
- **Stats:** a history that got no answer shows "Couldn't load the stats." with Try again instead of an endless empty ground.
- **Web loads every screen up front** (`asyncRoutes: false`): split per route, a screen not yet opened could not load offline and fell to Something went wrong. About 0.5 MB more on the first load; the App Clip is unaffected.
- **Dev:** Dev panel › Connection drops and restores the fake backend's one network (round, Order and Stats together).

### Screen sizes: more room, not a bigger design (owner, 2026-12-16)

Every layout was tuned on the iPhone 13 mini (375×812, safe area 50 top, 34 bottom). On the web at Pixel 9 size (412×923) the header touched the top edge, the nav did not adapt and the round's parts sat out of place. The owner: bigger screens get more room, with sizes as on the mini and the extra space shared out so parts keep their places, "but some things will need to get a bit bigger".

- **The mini is the reference and stays pixel-identical.** Everything below is a no-op at 375×812 with its real insets.
- **Safe area with a floor** (`theme/screen-size.ts`, `minInsets`): a screen reporting no inset (desktop web, Android Chrome, phones without a notch or home bar) still keeps 17 on top and 16 at the bottom, so the header sits 24 off the top and the nav 24 off the bottom. Expo-router gives the web zero insets, so the web gets its own `SafeAreaProvider` (`components/screen/safe-area.web.tsx`) and iOS Safari reads its notch and home bar.
- **Scale:** the lesser of width and height between the insets against the mini's, never under 1 (Pixel 9 about 1.10, Pro Max about 1.15).
- **Growth is modest and capped:** `grow(size, scale, { share, max })` takes a share of the scale (default half, at most +10%). The nav grows by half the scale, at most 6% (ring 58 → 62 on a Pro Max), its rings and row keeping their gaps; the header and its buttons keep their size.
- **Extra height is shared out:** `roomY` is the height beyond the mini's between the insets; `spread(room, weights)` splits it between a screen's named gaps by weight, never below the mini's.
- **Adopting it in a screen** (one line each):
  - insets: `useScreenInsets()` in place of `useSafeAreaInsets()`;
  - header and nav room: `useHeaderBottom()` and `useBottomNavSpace()` already follow the rule;
  - extra room: `const { roomY, scale } = useScreenSize()`, then `spread(roomY, { … })` for the screen's gaps;
  - a hero that may grow: `grow(size, scale)` with the screen's own cap in its `*-layout.ts`.

### A receipt to test the guest flow without an Apple Developer account (2026-12-18)

The owner wants the real path on an iPhone: receipt QR, Camera, App Clip card, the round. `npm run receipt` (`scripts/receipt.mjs`, dev only) serves a till receipt whose QR opens, on the phone, a landing page served from the laptop that stands in for the App Clip card; its Open goes to Expo Go (`exp://<lan-ip>:8081/--/j/<code>`), which stands in for the App Clip, and "Continue on the web" goes to the web app's `/j/<code>`. The QR points at the landing page, not straight at Expo Go, as a real receipt carries an https link and the card step is part of the flow.

### A Skia canvas lets go on the web when its screen is out of sight (2026-12-18)

The web stack keeps the screens under the top one mounted, and Chrome keeps at most 16 WebGL contexts, dropping the oldest (a ball goes blank). Pick your ball's 10 canvases stayed alive through the round, so Results went past 16. Every Skia canvas now comes from `@/components/skia-canvas` (lint enforces it): on the web it draws only while its screen is focused and is a plain view of the same size otherwise; its owner stays mounted, so motion state is kept. On iOS it is Skia's own `Canvas`.

### The stroke cap and skipped holes on Scores (owner, 2026-12-18)

At the venue's cap (9) a ball is done with the hole and the turn moves on. A score at the cap carries a quiet "MAX" (small caps, secondary text colour; on Scores after the number, on the In round row under it; no motion, no haptic), and VoiceOver adds "cap reached". `HoleScore.capped` is set from the strokes (finished and at the cap), not from how the hole ended, so a capped hole fixed down loses its mark. (Superseded the same day for the cap and MAX: The stroke cap counts, nothing is forced, below; the skipped-hole dash stands.) On Scores a hole a player left with no strokes shows "–" (VoiceOver: "skipped") so it can be spotted and fixed; a hole not reached yet stays empty.

### Open questions settled by the owner (2026-12-18)

The owner, who is also the designer, confirmed these as built unless a line says otherwise.

- **In round vs par:** a finished row shows that hole's vs par (strokes minus par), not the round's so far.
- **Hole in one on In round and Scores:** no visible flag. On Scores the solid white tile is the mark; VoiceOver says "Hole in one".
- **Scores on hole 1:** until hole 1 is settled everyone is 1st with a filled pill.
- **Ripple colour on Hole in one:** the two ripples keep the player's ball colour.
- **The same score fixed on two phones:** last fix wins.
- **Slow or failed fixes:** the hole picker closes at once; a turned-down fix shows a toast and is not retried.
- **Your group open at the round's end:** Results waits until the page is closed and comes 900 ms after (spec: group-in-round).
- **Home on Results:** the last button is "Home".
- **Leaderboard field:** the group is not in the field; "1st" means fewer strokes than everyone in it.
- **Leaderboard tooltips:** dropped.
- **"You" on the leaderboard:** only on this phone's claimed ball; with no ball claimed there is no "You".
- **Ties on the podium and the share cards:** as built (specs: results, share).
- **The shared image:** the paper only, no background.
- **A skipped hole on the share grid:** "–", as on Scores.
- **Return balls after a relaunch:** the app comes back on Results; Home brings Return balls back (spec: return-balls).
- **Join's camera after typing:** stays off until the window is tapped.
- **Not started header:** the ? sits in Fix a score's place until the round is live (spec: in-round).
- **Waiting for the ball:** the look as built (spec: in-round).
- **The aced ball's next turn:** it fades back in on the tee as the moment ends, without the roll.
- **Switching course mid-round:** each course keeps its own card. A switch before any score just changes course. A switch mid-round (Fern 5 over to Slate) starts Slate's card where its balls land (usually hole 1); Fern's scores are kept, not counted, and come back if the group returns to Fern (a stray ball on the other tee costs nothing). Results, Share and Stats show the card the round ended on. A hole in one celebrated on one course is not celebrated again for the same ball and hole number on the other. A round that ended by itself (every ball done) still moves if a ball lands on the other course's tee before `roundEnded`.
- **Slate's island shadow:** obsolete; new island images replaced it.
- **Stats header buttons:** as built (spec: stats).
- **Hole stats and the strip outside a round:** gone for good.
- **Stats ground per course:** the ground keeps its own course's colours, whatever course Stats shows.
- **Stats opening period:** Today, else Week, else Month.
- **Empty period:** zeros and "No rounds finished yet today." in the rail.
- **PAR's ground before a pick:** Fern's ground, with the derived sheet tones and cup colours (spec: pick-course).
- **Help copy:** as written in the catalogue for now; the owner tunes it on the phone. (Superseded 28 Dec: The playthrough on the iPhone 13 mini.)
- **Spec pages for the onboarding screens:** none; the code is the spec for Join, Pick your ball, Your name and Your group.

### Hole in one, missed and per venue (owner, 2026-12-18)

A hole in one that comes in while the hole view isn't showing (Scores, Fix a score, a page over the round, the app in the background, before the first ball has landed) is missed, not skipped: it plays once the guest is back on the hole view, if it is still the round's latest hole in one and its hole is still being played (the next hole not begun: no ball on its tee, no stroke on it; `missedPlays`). Only the latest plays, once; the turn is held on it meanwhile so the dial doesn't roll back. Its kind (coupon or later) is decided as it plays. Not after a reconnect: the "Back online" catch-up and the rest of the round at once play nothing and drop a missed one. The dim behind the moment and the ticket's dashed circle are per venue (`theme/moment-colors.ts`, following the course's ground): the dim is the ground's darkest tone at 80%, the circle the venue's `ink` 58% toward white. (The ticket's words: The coupon's words in one soft ink, 21 Dec.) CYNC keeps the walkthrough's values in its config. Replaces "Skipped means never played" and "The dim is the walkthrough's" (above).

### An emptied name is the colour, also in the round (owner, 2026-12-18)

On Your group during the round, a field left empty sends an empty name, so the player goes back to their ball's colour name, as an open seat does before the round. `ROUND_NAMING` no longer keeps the old name; this differs from the walkthrough's `Scr_grp`.

### Share keeps the photo for the round (owner, 2026-12-18)

The With photo card's photo lives in `navigation/share-photo.ts`, in memory only. Share opened again in the same round shows it; leaving or changing the round drops it, and it is not kept across a relaunch.

### The coupon outlives its round (owner, 2026-12-18)

An unused coupon stays on the phone after the round ends or is left, until it is used or the visit ends (the tab paid, or 12 hours, the cards' rule). The Order tab's dot shows on Join and Stats whenever one waits. It is redeemed by the round's code (`RoundService.redeemCoupon`, which replaced the session's), so Order can use it from Join; outside a round the order goes to a table. One coupon at a time: a new round's own coupon replaces an older kept one (superseded 21 Dec: Every hole in one earns a coupon). Not refused while reconnecting: the service answers for itself. The round's own Order dot follows the same kept coupon (`couponBadge`), hidden while a coupon moment plays and popping as its ticket lands.

**It keeps its colour (owner, 2026-12-29).** The ticket turned PAR's green after Play another round, "not one of the ball colours": its colour was looked up in the round in hand. A coupon now carries the colour name of the ball that earned it (`OrderCoupon.colorName`), taken from its round and saved with the order, so the ticket stays that colour until the coupon is used or the visit ends. With several held it shows the oldest's, the one used next.

### Every receipt is a new fake round (2026-12-18)

The fake backend opens a desk round for the configured desk code or any code that passes a check digit (the 4th digit is the sum of the first three mod 10, `simulator/desk-code.ts`), each code its own round, autoplaying once a phone claims a ball. Rounds started from the dev tools never get a passing code, so they stay paused. `npm run receipt` prints a fresh passing code on each bare load and finds Metro's port itself.

### The stroke cap counts, nothing is forced (owner, 2026-12-18)

Making a player stop putting through the app is too hard, so the cap only stops the counting. The cap is 15 for every venue (`rules.strokeCap`; OPEN: Stroke cap per venue). Strokes past it are not counted (`strokes` and `sensed` stay at the cap), but the ball is not finished and the turn stays with it: it moves on only as for any ball still on the hole, when it is holed, another ball strokes (Stroke fallback), or it turns up at a later tee (the hole is then left, counted at the cap). Another ball put on the tee meanwhile is put down early. On the last hole a ball at the cap that is never holed keeps the round going until the round service ends it (balls returned or the desk), as any ball left on the last hole. (Changed the same day by the owner: a hole still out with strokes when the round ends counts as left, its strokes at most the cap; one with no strokes stays uncounted.) A fix is still held to the cap and no longer finishes the hole. Nothing on screen shows the cap: the MAX mark, `HoleScore.capped` and "cap reached" are gone. The simulator now holes every ball, now and then a little past the cap.

### The receipt link page: one button by device (owner, 2026-12-18)

The receipt's QR opens the web app at `/j/<code>`. On the web on an iPhone or iPad (an iPad that reports a Mac counts by its touch), it shows a page in Join's look (spec: join-link): the code typing itself into the boxes, one Open round button that opens the App Clip, and a quiet Continue in browser that goes on to Join with the code typed in, as the fallback. On the web on any other device, and in the app itself (Expo Go, App Clip, iOS app), the link skips the page and goes straight to Join typing the code, as before. Open round uses `EXPO_PUBLIC_APP_CLIP_URL` (`{code}` for the round code; OPEN: App Clip link from the landing page), Expo Go on Metro in development, and the page's own link otherwise. `npm run receipt` no longer serves a page of its own; its QR points at the web app on Metro. (Replaced the same day: the page is now a standalone static page, see The receipt link page without the app.)

### The first paint is the ground that will show (2026-12-18)

The owner saw CYNC green, then Fern, then Slate on a reload. The web page now starts on the ground the app last showed (`page.ground` in localStorage, read by an inline script in `public/index.html` before the first paint; `paintPage` in `components/screen/page-splash.web.ts` keeps it, the html background and `theme-color` in step, so Safari's overscroll shows the ground's top colour). The layout waits for the saved course before its first themed paint. The static defaults (first ever visit, favicon, native splash `#186E49`) are PAR's Fern, the default venue; a per-venue build will set its own.

### Web first, the App Clip as the iPhone upgrade (owner, 2026-12-18)

The App Clip cannot get under 15 MB (checked earlier), so the Camera can't open it straight from the receipt QR and an iPhone guest always lands on the web first. Web only was considered and turned down: the app runs much better natively. So the receipt link opens a page that is as light as possible on iPhone, pointing to the App Clip with the browser as the fallback; everyone else goes straight into the web app. Keeping the App Clip small still matters (its download is the wait after Open round).

### The receipt link page without the app (2026-12-18)

After Web first, the App Clip as the iPhone upgrade, the page an iPhone guest lands on must not load the web app (about 2.5 MB of code, plus CanvasKit) only to send them to the App Clip. It is now `public/join-link.html`: plain HTML, CSS and a few lines of script, about 15 KB plus two subset fonts (about 31 KB), in Join's look by hand (spec: join-link; change it when Join's look changes). The host serves it for `/j/<code>` (OPEN: Web host for receipt links). On an Apple touch device it shows the page; anywhere else it replaces itself at once with the web app's `/join/<code>`, which goes straight to Join typing the code, as `/j/<code>` still does inside the app (native deep links, the App Clip, a host without the rewrite). Continue in browser goes to `/join/<code>` too. Open round uses the page's `app-clip-url` meta (OPEN: App Clip link from the landing page), Expo Go on Metro when `npm run receipt` serves the page. The in-app landing, its copy and `PrimaryButton`'s `href` are gone. The page drops Join's ? (its help sheet is app machinery). It reads the ground the app last showed, as `public/index.html` does; `paintPage` now also keeps the course's ink and button colours, so the badge and Open round match on Slate too.

### The receipt link page: the owner's design (owner, 2026-12-18)

(Superseded 28 Dec: the page becomes the intro, The playthrough on the iPhone 13 mini.)

The page no longer copies Join's look. It shows the venue's app icon (PAR's mark on a tile in the ground's own gradient, with a faint ring), "Round <code>" under it, and at the bottom a white Start playing pill with an arrow (the App Clip) over a muted Continue in browser (`/join/<code>`). No header, no code boxes, no line; the content only fades in. Measured from the owner's reference at 390 × 844 (spec: join-link). The tile takes its colours from the saved ground, so every course and venue gets its own icon without new colours; `paintPage` keeps only the ground and the ink, the button colours went with the badge. Fonts: Unbounded 700 and Lexend 600 Latin subsets (about 33 KB) replace the 400s; the page is about 13 KB.

### Every hole in one earns a coupon (owner, 2026-12-21; decided in issue #7)

Replaces "The coupon is in the game state" (the round's first hole in one gives it), "One coupon at a time" in The coupon outlives its round (18 Dec) and Coupon hole in one's take-back.

- **Coupons belong to the round, with no cap.** `game.coupon` is now `game.coupons`: every hole in one adds one (its ball and hole), in the order they happened. A fix away from 1 never takes one back.
- **A lasting id per coupon.** The round carries a lasting `id` from the service (join codes come back); a coupon's id is the round's `id` and its holing's `seq`, the same on every phone. The fake gives every round its own id and keeps the coupons of rounds it has dropped, so a coupon stays valid after its round and across rounds on the same code (OPEN: Coupon after the round).
- **Redeemed one by one.** `couponRedeemed` names the coupons it uses. `RoundService.redeemCoupon(ids)` redeems all or none: `alreadyRedeemed` if any was used by any phone, `noCoupon` if any is unknown.
- **Every hole in one plays the full coupon moment** while the venue has the coupon; `momentKind` decides by the hole in one's own coupon. A missed one is still only marked seen, as before.
- **Order, until its own issue lands,** still holds one coupon: a kept one from an earlier round first, else the round's oldest unused one. Its `OrderCoupon` carries the coupon's id.
- **Dev tools.** The simulator's status counts coupons (waiting / redeemed); Redeem uses the oldest waiting one as another phone; Coupon hole in one only switches the coupon feature on before the hole in one, since every hole in one now plays the coupon (the take-back is gone).

### Demo mode and the laptop console's link (2026-12-21)

For the market stand (docs/demo-script.md). `npm run demo` starts Metro with `EXPO_PUBLIC_DEMO=1` (`scripts/demo.mjs`, so it runs in the Windows shell); the web app on that Metro is in demo mode too. Demo mode is its own flag, not `__DEV__`: the dev strip never shows, and `DevTools` mounts the demo link instead (`src/dev/demo/`); `/dev/panel` stays reachable on the laptop. The fake round is manual: claiming a ball on a desk round starts no autoplay, and autoplay adds no simulated phones, so the other balls keep their colours as names; it also skips the wait before each phone it would have added, which at 1× held the first tee back by up to 30 s and made the console's Autoplay look dead (owner, 2026-12-21). Autoplay in demo mode runs at 4× (`DEMO_SPEED`, the console's key and the silence fallback alike). `npm run receipt` (now `scripts/receipt/`) serves the console at `/console` and a WebSocket relay at `/link` (`ws`, a devDependency, laptop only): the console sends a beat every second, the phone its readout (hole, who's up as the app names them, their strokes on the hole, autoplay on or off) every second and on each change, and the relay passes each side's messages to the other. The console shows a red Phone not connected when no readout came for 3 s. The phone finds the console from the receipt link (the link page's `link-query` meta, `?console=<host>:<port>`, added to both its links), remembers the last one, and before any link tries Metro's host at port 8090; it reconnects with the round's backoff. A phone that has heard the console and then hears nothing for 3 s turns autoplay on at 4× by itself (once per silence) and opens a fresh socket; autoplay stays on after the console is back, until the owner turns it off. (Superseded 28 Dec: autoplay never starts by itself, The playthrough on the iPhone 13 mini.) The console's keys come next (the ball keys on the arrow keys; every other control a clicked button).

### The console's keys (2026-12-21)

The console (`/console`) has seven buttons, each sent to the phone over the demo link as `{type: 'key', key}`; the phone checks each against the round it has and does nothing when the key can't act. Only the four ball keys have shortcuts, on the arrow keys, shown on their buttons: ↓ On the tee, ↑ Stroke, → Holed, ← Undo last. Autoplay, Finish the round and Balls returned are clicked only. The readout carries which keys can act; the console greys out the rest, and all of them while the phone is not connected. The ball keys move the ball that's up (`turnControls`, as the dev strip's Tee, Stroke and Holed) and, with Undo, work only with autoplay off and the round not over. **Undo last** takes back the round's last `ballAtTee`, `stroke` or `ballHoled` (`SimulatorControls.undoLastSensed`): the simulator replays the round without it (later events kept, renumbered), and the phone joins again, as the dev panel's Replay does; a hole in one undone takes its coupon with it. Autoplay toggles play at 4× and pause. **Finish the round** closes Order and the keyboard, enters the round first on a phone that hasn't (the first open ball, or its own; no names filled), else goes back to the round page (closing Your group, Stats and their sheets), plays the rest at once (`playToEnd`) and sets the round page's `toResultsNow`: the round then leaves for Results at once, closing Fix a score and cutting a hole-in-one moment in play, instead of waiting for them. Balls returned is `endRound('ballsReturned')`.

### The prefilled demo card (2026-12-21; issue #21)

In demo mode Order's card form opens with the test card already in it (4242 4242 4242 4242, 12/30, 123, 10001, the dev strip's Fill card entry, `TEST_CARD`), so the visitor only taps Add card. `src/dev/demo/demo-card.tsx` fills it through the `useCardFill` hook-in when `formOpen` turns true; Order's code is unchanged, there is no saved card on the cards sheet, and without demo mode the form opens empty.
The keyboard stays down when the card comes prefilled (owner, 2026-12-21): `DemoCard` sets `prefilled` in `useCardFill` while mounted, and the card form then skips focusing the number field, so the keyboard never rises; outside demo mode it still rises on open.

### Every new round opens on the default course; Pick your course closes (owner, 2026-12-21)

- **The pick belongs to its round.** The saved pick (`venue.course`) carries the round's id. Within one round it holds as before: a relaunch keeps it and a tee still moves it. Joining a different round (another join code, or the day pass's next round, which has its own id) starts again on the venue's default course (Fern at PAR), never a course from an earlier round. One seam: `round/follow-course.ts` enters each joined round into the course store, which drops a pick made in another round. A pick saved before this change has no round and is dropped.
- **Close, not Back.** Pick your course's top-left button is the X (`dismiss`, labelled Close) other screens use; it still leaves the round to Join.

### Next visitor and Skip to round on the console (2026-12-21; issue #16)

Two stand buttons under the round keys, clicked only, no shortcut and no confirm step.

- **Next visitor** works from any screen and even with no phone connected. The receipt server prints a fresh receipt (`freshCode()`) and every open receipt page, which listens on the relay as `role=receipt`, redraws itself with the new code. The phone, if connected, starts a **new visit** (`navigation/new-visit.ts`, product code, so a receipt from another venue can reuse it): it closes Order and the keyboard, drops a pending join link, goes back to Join and wipes the visit (`navigation/visit-wipe.ts`): Order's cart, cards, tab, table and coupon (`clear`), the round (`leave`: join code, entered) and the course pick (the course store's `forget`, so the venue's default course). The wipe also clears what each store saved, so a relaunch shows the same empty Join. Join is keyed by the visit, so its code boxes start empty. The demo code then resets the simulator, which drops the round and every earlier round's coupons, so the old code no longer joins and no old coupon can be redeemed. Next visitor goes ahead even while another key is in progress.
- **Next visitor also clears Stats (owner, 2026-12-21):** the wipe also forgets the phone's own finished rounds (`stats.phoneRounds`, the stats store's `forget`, saved copy included), so each visitor's Stats starts empty, also after a relaunch.
- **Skip to round** joins the round of the receipt last shown on the laptop (the server adds its code to the key), takes the phone's ball or the first open one, enters the round and goes to it, past Join, Pick your ball, Your name and Your group, with no names filled. A phone already in that round goes on from where it is; one in another round goes back to Join and joins the receipt's round; on the round the key does nothing, and the console greys it out.

### The coupon's words in one soft ink (owner, 2026-12-21)

"I don't think the text on the coupon should match the background colours, it should just be a soft blackish colour that looks good on the coupon — this makes it seem see-through." The ticket's name and line (Order, the hole-in-one moment) no longer take the venue's or course's ink: they are one soft near-black on the white paper everywhere, `ticketColors.ink` `#1F2124` and `ticketColors.muted` `#64686D` (`components/ticket/ticket-layout.ts`). The venue's `ticketInk` and `ticketMuted` are gone. Only the words change; the dashed circle still follows the venue's ink.

### A relaunch mid-setup (owner, 2026-12-21)

"when I close mid setup it always takes me back to Pick your course, even if I already did that; that shouldn't happen." A resumed round now lands on the setup step the guest was on, with the earlier steps under it, so Back and Close work as before; nothing new is saved, each step is read from what it left behind (`resumedRoutes`, `navigation/course-flow.ts`). Pick your course is done once the course store holds a pick for this round (or the phone holds a ball, or has entered the round); Pick your ball once the round service gives this phone its claimed ball back, which opens Your name with that ball up; Your name once that ball has a name, which opens Your group; Your group once Join the round was pressed (`round.entered`), which opens the round. Back on the reopened Your name still releases the ball, as before.

### Order uses several coupons, one ticket with a count (owner, 2026-12-21; issue #20, decided in #7)

Replaces "Order, until its own issue lands, still holds one coupon" in Every hole in one earns a coupon.

- **Kept, not replaced.** Order holds a list (`coupons`): every unused coupon this phone has seen, from every round, until each is used or the visit ends (the tab paid, or 12 hours). The earlier rounds' first, then the round's own unused ones (`follow-round.ts`). Saved with the order; a saved order from before (one `coupon`) reads as none.
- **One coupon, one drink.** `freeItemsOf` frees the priciest drinks, one per coupon, up to the coupons held; the order sends the free items and the coupons it uses (the oldest first) and redeems them only when it goes through. On `couponUsed` it isn't placed and drops the coupons it tried; the round's still-unused ones come back with its next change.
- **One ticket with a count.** "Free drink" / "Any drink, on the house"; "2 free drinks" / "Any drinks, on the house"; partial use "On your Lemonade · 1 more free drink"; all used "On your Lemonade and Cola" (owner: the drinks as a list; each drink named once, `listed` in the copy catalogue, since Hermes has no `Intl.ListFormat`). The circle fills only once every coupon is used. The Order tab keeps one dot, no number.
- **Money.** Each free drink comes off the subtotal; tax on what is left. Your order, the receipt and the closed tab say "Coupons" / "Coupons · 2 free drinks" for two or more. A placed order keeps `freeItems` (a saved one with the old `freeItem` reads as that one drink).

### The venue comes from the receipt code, and another venue starts a new visit (2026-12-21; issue #17, decided in #8)

Supersedes "Every receipt is a new fake round" where it differs.

- **The round names its venue:** `Round.venue`, filled in by the round service; the real backend sends it with the round, and nothing in the app reads the code for it. Only the fake does (`venueOfCode`, `simulator/desk-code.ts`): the first digit names the venue (1 CYNC, 2 PAR, 3 Tap Ins, 4 Sand Valley) and the check digit stays. A code starting with any other digit fails as a wrong code, the configured desk code too. Scanned links and typed codes work the same; the link gets no extra part. A desk round gets its venue's courses (`RoundServiceSetup.courses(venue)`). Rounds the dev tools start are at the dev strip's venue. `npm run receipt` prints codes for any of the four venues until the console's venue picker lands (landed 21 Dec: The console's venue picker).
- **The app follows it:** whenever a round arrives (join, link, relaunch), the app's venue becomes the round's (`followVisitVenue`, `navigation/visit-wipe.ts`), so Pick your ball onward wears its look, rules and features. Join picks its next page from that venue, not from the theme, so a venue whose fonts are still loading still gets its own first step (Pick your course or Pick your ball).
- **Another venue, a new visit:** the phone keeps its visit's venue (`visit.venue`, saved). A round at another venue wipes the visit's Order (cart, cards, tab, table, coupon) and Stats, as Next visitor does; the earlier round is already left and the course pick already belongs to the new round. Within one venue's visit the tab and coupons carry over. Next visitor forgets the visit's venue, so the next round starts a visit at its own.

### The console's venue picker, and a receipt and link page in each venue's look (2026-12-21; issue #18, decided in #8)

- **CYNC is not in the demo (owner, 2026-12-21).** The console's picker offers PAR, Tap Ins and Sand Valley (`DEMO_VENUES`, `scripts/receipt/demo-venues.ts`), PAR picked when the console opens; clicked only, no shortcut. The receipt server never prints a CYNC (1xxx) receipt: a receipt asked for with a code outside the demo's venues is printed afresh, as a bare load is. CYNC stays in the app as a venue, and its link page still wears its look.
- **Next visitor prints the picked venue's receipt.** The console sends the pick with the key; the server prints one fresh code at that venue (its digit, the check digit kept; `freshCode`), every open receipt page redraws with it, and a bare load prints at the last picked venue. The receipt wears the code's venue: its mark (the app's seat mark, in ink) and name on top in place of "MINIGOLF / Course & Bar", except PAR, whose mark is its name: its mark sits above "MINIGOLF / Course & Bar" (owner); PAR's adds **Day pass**. The rest of the till receipt stays. Its words are laptop-only English in the script.
- **The phone's empty Join wears it too.** The relay sends the pick to the phone with Next visitor; after the new visit the demo code sets the app's venue to it. In demo mode the phone saves the venue it wears (`demo.venue`, `src/dev/demo/demo-venue.ts`) and wears it again after a relaunch, unless a resumed round already set one; a phone that missed Next visitor keeps its last venue's look.
- **The link page wears the code's venue, from the app's data.** The venues' grounds, inks, names and seat marks (paths and box) moved into `src/venue/looks.ts`, a plain data module the venue configs import (PAR's from its Fern course); `cssGradient` moved to `theme/css-gradient.ts`. `npm run receipt` imports them in Node (`scripts/receipt/main.mjs` adds the `.ts` the app's imports leave out) and fills the static page's new `venue-look` meta, `theme-color` and the tile's mark, so a venue's new ground reaches its link page with no other edit. The static `public/join-link.html` keeps PAR's look by hand for a real host, where the meta stays empty and the saved ground applies (spec: join-link). The mark is 68.16 high when wide (PAR's 94 × 68.16), else 85.2, as the venue badge sizes wide and square marks.

### The round service starts the next round on a day pass (2026-12-21; issue #22, decided in #6)

The service side of Next round on a day pass; the screens are #23. This settles the map's fog on the round service contract for a next round.

- **The round says it's a day pass:** `Round.dayPass`, filled in by the round service, a flag on the round, not a venue setting. The fake sets it for PAR rounds (`hasDayPass`, `simulator/desk-code.ts`).
- **One call, "next round for these balls":** `RoundSession.nextRound()` on the round in hand, from any phone in the group. The first call opens the next round; every later call, from any phone, gets that same round back (once per round). It answers like a join (`{ ok, session, claimedBall }`), so the phone needs no Join or Pick your ball. Refused with `invalid` on a round that isn't a day pass or whose balls are back (`roundEnded`); `unreachable` while offline.
- **Same balls, seats and names, its own id:** the next round has the same balls; each claimed ball keeps the phone that claimed it, and every named ball its name (the next round's log starts with those `playerJoined` and `playerNamed`). It shares the receipt's join code, so a join by that code (a relaunch, a scan) gets the receipt's latest round. Everything that told rounds apart by join code now uses the round's `id`: going on to the round (`round.entered` holds the round id), the round screen's key, Order's table hold and its coupons (`OrderCoupon.roundId`), the Share photo and the phone's finished rounds in Stats (one per round id, the 12-hour same-code window is gone).
- **Every phone hears it:** the old round's stream gets `nextRoundStarted(round)` (the next round's id). The round store shows it as `nextRound` and does not move by itself; the screens decide when, then call the store's `playNextRound()`, the same call for the phone that asks and the ones that follow.
- **The store moves on:** `playNextRound()` follows the next round with this phone's ball claimed and named, not entered, the events of the new round only. Its new id puts the course pick back to the default (PAR: Pick your course again; the tee decides, as before).
- **The day ends at the desk:** `roundEnded` on the last round ends it and every phone goes to Join, as before. No call for "done for today", no cap on rounds.
- **Kept:** the open tab and the unused coupons; Order keeps both across rounds as it does across codes (`follow-round.ts`). Paying the tab still keeps only the round in play's coupons.
- **The fake:** the simulator opens the next round with the same balls, claims and names and a new script without phones joining; it autoplays at the desk speed as a desk round does, not in demo mode. The dev panel's End section has Next round (another phone).

### Play another round on Return balls (owner, 2026-12-21; issue #23, decided in #6, pick B)

The screens of Next round on a day pass; the service side is The round service starts the next round on a day pass.

- **Return balls on a day pass** (`round.dayPass`) reads "Done for today?" over "Your day pass covers more rounds. When you're done, bring every ball back to the front desk.", with Play another round under it while the balls are out. Results is unchanged; other venues' Return balls too.
- **Play another round** calls the store's `playNextRound()` and glides forward to Pick your course where the venue has courses (`nextRoundRoute`), else to the round, entered and not started, with only Join under it. Ball, name and seat are kept: no Join, no Pick your ball; Pick your course's Play goes straight to the round once this phone's ball is claimed and named (`afterCourseRoute`). The page holds what it showed until it has gone (`navigation/use-next-round.ts`), since the store moves first. Unreachable: the round's toast, nothing moves.
- **The other phones follow by themselves:** Return balls follows `nextRound` once nothing covers it (Order, Stats), and again when the connection comes back; Results' Home (and its ×) leads to the next round once it has started (`homeTarget`), else to Return balls as before, and to Return balls if the next round can't be reached. No banners, prompts or haptics.
- **Done for today has no button:** the desk checking the balls in ends the day; every phone goes to Join, as before.
- **Results' close warning on a day pass** drops "Next, bring your balls back to the front desk." and keeps "You won't be able to open these results again."
- **A relaunch during the next round's setup** lands on Pick your course alone: `resumedRoutes` reads a claimed, named ball without a course pick for this round and not entered as the next round's setup (in a first round a named ball always follows a course pick). After Play it lands on the round, with Pick your ball under it as for any entered round.
- **Close on the next round's Pick your course goes back to Return balls (owner, 2026-12-21)**, gliding backwards, with only Join under it; the first round's Close still leaves to Join. The store has already moved, so Return balls shows the next round (same balls, Done for today?); its Play another round sees this phone seated and not yet on to the round (`inNextRoundSetup`) and glides forward to that round without calling `playNextRound()`, which on the next round would open a third one.


### Fixes from the web sweep at five phone sizes (2026-12-21; issue #9)

- **Scores' totals count what its places count.** Mid-hole a ball's total included the hole it had just finished while its place counted only settled holes, so `+2 1st` sat beside `E 1st`. While the round is on, a column's vs par and its place both come from `game.settledRanking` (the holes every ball is done with; going last still never puts you ahead); once the round has ended, both from `game.ranking`, so the scorecard cover agrees with Results. Replaces "Vs par in the totals is the ball's own" under Scores (step 4.6).
- **The leaderboard's field has the group in it.** The field is the venue's history without this group, so a total worse than everyone's was placed one past the axis's count (`#1,136` of `1,135 players`). The leaderboard now adds the group's totals to the field (`fieldWith`): its count, places and bars include the group, so no place is past the count.
- **The list's "Strokes" heading reads in full on the web.** The heading is 96 wide, centred over the 44-wide strokes column; on the web a one-line text is capped at its parent's width and was cut to "St…". The heading drops its one-line limit; the sizes are unchanged.

### Short and bigger phones from the web sweep (owner, 2026-12-21; issue #9, items 4–8)

The rule stands: big phones and the web keep the 13 mini's sizes and share out the extra room, some parts grow a bit; short phones (SE, 375 × 667) give up gaps and flexible parts first, never by overlapping. The 13 mini is unchanged everywhere.

- **The round on SE:** the ball keeps 8 under the header and the label 8 over the Players heading. What does not fit comes, in turn, from the list's bottom margin, up to 12 between the ball and its name, the ball (to 0.75), then the rows (to 36) (`roundLayout.short`, spec: in-round).
- **Join on SE:** the boxes keep at least 24 over the nav. The gaps around the scan window (under the header, over and under the line, over the nav) give up to half first, then the window shrinks (`JOIN_LAYOUT.minAboveNav`, `shortGapCut`).
- **Scores fits 4 balls on every phone:** up to 4 the columns share the width; from 5 they keep 84 and scroll sideways. Replaces "From 4 each column keeps 84" (spec: scores). The full scorecard follows.
- **Bigger phones share the room** (`roomY`, `spread`): Scores' rows take up to 4 more each (tiles keep their size); Your group (before and in the round) and Pick your ball put a quarter over the title, a quarter over the list and keep half over the button; Your order puts a third over its first line. Fix a score already centres its rail and caption in the band, so it is unchanged.
- **Leaderboard flags** keep 8 between a label and the balls of the flag stepped over it (`BOARD.flagGap`).

### The phone's console lands on the laptop in demo mode (2026-12-22)

So an agent can read what the phone logs without the owner pasting Metro output (issue #12 took three pastes). In demo mode on a phone (not the web app), `src/dev/demo/phone-console.ts`, the first import of `dev-tools`, wraps `console.log/info/warn/error` (the originals still run), and the global error handler; unhandled promise rejections arrive through React Native's own dev warning. It keeps the last 500 entries (ms since start-up, level, text; an Error with its stack) from before the demo link connects, sends them all when it does, then each as it comes, as `{type: 'log', entries}`. The relay never passes these to the console page: `npm run receipt` writes each as `+1234ms warn text` (a stack indented under it) to `logs/phone.log`, with a `===== phone connected <local time> =====` line on each phone connection. Each server start begins a fresh file and keeps the last as `logs/phone.prev.log`. Product code is untouched; no new dependency.

### Join's next page comes from the round in hand (2026-12-22)

Sharpens "The venue comes from the receipt code". Join reads the joined round's venue when it moves on (`joinedVenue`, `navigation/course-flow.ts`), for a typed code, a scan, a receipt link and a relaunch alike, never a venue kept from an earlier render: a Tap Ins or Sand Valley code on a phone that last wore PAR goes to Pick your ball, a PAR code after Tap Ins to Pick your course.

### The receipt and console pages use shadcn (owner, 2026-12-28)

Both laptop pages are React with shadcn components on Tailwind (`scripts/receipt/pages/`, the components in `ui/`). `npm run receipt` bundles them with Vite in memory when it starts, so there is no build step, and a change to a page needs a restart. All of it is dev dependencies; the App Clip and the web app don't carry it. The receipt loses its DEV ONLY box: a new receipt comes from the console's Next visitor (or a load of `/`), a chosen code from `/?code=1234`, and a missing Metro is told in the terminal only. It lies on its venue's ground, with the round code in large digits. The console's buttons, shortcuts and messages are unchanged; autoplay's button reads Start autoplay or Pause autoplay and is lit green while it plays.

### The playthrough on the iPhone 13 mini (owner, 2026-12-28)

Decided after the owner played the whole app through; built ticket by ticket on GitHub, so an entry here may not be in the app yet.

- **The receipt link page is the intro, for everyone who scans.** "How it works", a short list of steps with a small picture each, one Start playing button: the App Clip on iPhone and iPad, the web app elsewhere. There is no Continue in browser (owner, 28 Dec): closing the App Clip's card only returns to the page, so on an iPhone the first tap opens the App Clip and every later tap goes to the web app; without an App Clip link the first tap does too. It replaces the app icon and "Round <code>". A typed code skips it: that guest already has the app open. The steps: choose the course you’ll play first (only at venues with a course picker); pick your ball and add your name; just play, we keep score; order drinks, brought to you on the course (owner, 29 Dec: the old words were awkward for someone opening this for the first time, and the drinks line now says they are brought to where you are; not "to your hole", which sounds sexual, 28 Dec). The line under the title, "Setup takes 1-2 min", says how long setup takes, not that there is no app to install (owner, 28 Dec); "You’ll be playing in a minute or two" was turned down (owner, 29 Dec). Its composition and slow one-by-one motion are Runbuds' "How it works"; its sizes and spacing are our own, tuned for the iPhone 13 mini, every step on two lines (owner, 28 Dec; spec: join-link). Of three refinements the owner took the spacing of Even and kept the slow motion (29 Dec). The type is each venue's own, as in the app, sized to look the same at each. The pictures move once after the entrance, and each has its own things. The venue's mark is rendered into the balls by the app's ball shader (`npm run intro:balls`, images per venue), because laid over a ball image it looked stuck on. The score is one flipper with one number and no ball colours: a dark split-flap card on two steel wires at its middle, where the top half of the 2 falls forward and lands as the bottom half of the 3, once and calmly, every part inside the card's outline (29 Dec; spec: join-link). Turned down: turning the whole card, over its rings (too big, then a strange bounce and fade) or down over the old one (it came out of nowhere) (owner, 29 Dec); and before that a white split-flap, a tabletop counter, a board with two cards in ball colours, a count in a putter's face, which reads as if the putter counts, a plain putter, score tiles and a phone. Under the card and the balls lies a small, close shadow (owner, 29 Dec); the larger, softer ones looked weird. The drink is the Coca-Cola bottle, better than one without a brand (owner, 28 Dec).
- **Help answers why someone is stuck,** not what is on the page. Same sheet, new words; it may hold a picture where words fall short. Your group during the round and Return balls keep theirs. Stats is the exception: one line that says what the page shows, everyone's scores from previous rounds played here (owner, 29 Dec: the old lines, on when your group appears and what +5 means, read as really weird).
- **Order's Help opens by itself** the first time Order opens in a visit, and on no other page. Order's subtitle stays as it is. It says two things: order and keep playing, we bring it to the hole you're on; at a table, scan the code on it (owner, 29 Dec). Not "tap the pin", which confused: a table's code scanned with the phone's own camera sets the table by itself, and someone with no place set is asked for it before ordering. Nothing about the tab or paying once: not needed there.
- **An order follows the group:** it goes to the hole they are on when it is ready, not the one they ordered from. Your order shows where it will be brought beside the card it goes on, two buttons of one structure and height, the place left (owner, 28 Dec: side by side, the glass tiles with a white circle each, over a split bar and words without a surface). The place opens the Bring it to sheet; no extra step in ordering. The place reads "The course" there, on from the label "Bring it to", with the map pin as for a table: "Your group" was vague, and a hole number was turned down because it changes and people might not realise (owner, 29 Dec); "Where you’re playing" is too long for a tile and "Your hole" has a double meaning (owner, 28 Dec). The sheet keeps its own words and its flag. And the tab's total is not on the card's button: the main button has this order's amount and Your tab the total so far; VoiceOver still says the total after this order.
- **Names:** letters of any script, digits, spaces, hyphens, apostrophes and full stops; other signs do not appear when typed. At least 2 letters, or 1 in a script where one character is a whole name. In the round a name that is too short goes back to the old one; an emptied one is still the ball's colour.
- **No same name twice in one round,** capitals ignored: the second can't go on until they change it. Two phones sending the same name at the same moment is let through; not worth preventing.
- **Names on the leaderboards are public,** with no opt-out: a nickname is enough, and Your name says "This shows on the leaderboard."
- **Pick your ball asks "Which is yours?",** with "Match the logo color on your ball." under it: the guest already has a ball, so the page asks which one it is. Short, so it stands on one line at every venue on phones 360 wide and up (owner, 28 Dec). The page keeps its name in docs and code. The balls are centred between the title's real height (one line or two) and the button, and stay at least 26 under the text; where that is short, the room under the last names, the rows' gap (to 16), then the balls give.
- **A new receipt at the same venue keeps the visit** (tab and coupons), as before. Only in demo mode does joining with any new receipt start a clean slate, so a Next visitor the phone missed does no harm.
- **The console picks 2 to 6 players** (issue #30), beside the venue picker and counted from the next receipt, 4 when the console opens. The number is in the receipt's code, so a phone that missed Next visitor gets it too: the second and third digits mod 5, plus 2 (`playersOfCode`, `simulator/desk-code.ts`). The configured desk code keeps its 4 balls. That leaves 20 codes for each venue and number of players, so the receipt server does not repeat any of its last 10.
- **Autoplay never starts by itself in demo mode,** also not when the console goes silent: the phone waits.
- **The venue's mark in the header is a button.** It keeps its circle and opens a sheet about the venue and the app, with a link to the venue's website. Turned down: taking the circle away, and opening the website straight from the header (it takes people out of the app mid-round).
- **Stats is titled "Leaderboard" at venues with one course;** with a course picker the title stays the course's name. The code keeps calling the feature Stats.
- **The tab swapper loses its capitals:** normal case in the item names' font, on Order and Stats alike. Order showed too many text styles in one view.
- **Results' leaderboard keeps its chart and says what it means:** the result is the heading ("You beat 34%", under it "of players here in the last 30 days"; the share is of the other players), only the player's own bar is lit, and the row under the chart reads "More strokes" at the left end and "Fewer strokes" at the right (owner, 28 Dec); Numbers, the strokes every 5 under their bars, was turned down. The Bars, Crowd and Climb prototypes were turned down, and so were Ends, Beaten and Split: too much text under the chart. A count in the heading ("You beat 243 of 1,139 players") with every beaten bar lit went the same day for the shorter percentage and the one bright bar (owner, 28 Dec).
- **Toasts are a raised card, not a dark one:** the old card was nearly the colour of the lower ground, so only its shadow showed. It now wears the sheets' lower colour with a thin light edge and the button's shadow, a pill on one line, for errors and neutral notes alike; no icon and no error colour (look: COMPONENTS, `Toast`).
- **Headers hold still on every page** (owner, 29 Dec): on Stats and Your order the buttons and the title scrolled away with the content, on Order's menu they stayed; now they stay everywhere. The content fades out under the header, over the same 32 as on the menu, with no bar or colour behind the header.

### Swiping between pages and back (owner, 2026-12-29)

- **Between the nav's pages:** Order, the centre (Join, the hole or Return balls) and the right tab (Stats, or Scores once the round has started). A finger to the right goes one page left, to the left one page right. Where the nav has no page, the content gives a little (at most 56) and comes back.
- **Back from the left edge** (the first 24, native only): Your group, Share, Your order to the menu, Pick your ball where its back goes to Pick your course, and its Your name and Your group steps, each to the step before. Those two stay on the page, so only the old step follows the finger, with the ball; the main button holds still, as the header does. Letting go, the old step goes on out from there while the step before glides in, and the ball rolls from where it is straight to its new spot: nothing comes back first (owner, 29 Dec: "it like bounces back for a second strangely"). Off while a step is still changing or being sent.
- **Not** on Pick your course, or on Pick your ball's first step at a venue with one course: their button leaves the round. Results swipes between its own steps. On the web the browser's own edge swipe goes back, so ours is not there and page swipes don't start within 24 of the sides.
- **How it feels:** only the content follows the finger, 1:1, fading as it goes; the header and nav stay still. It turns at 30% of the width, or at a flick of 500 a second from 16 on; otherwise it springs back with the finger's speed (no bounce with Reduce Motion). The next page comes in with the usual Glide. No haptic, as for all navigation. Values: `motion.pageSwipe`.
- **The hole's dashed dial circle goes first** (owner, 29 Dec): it fades out as the finger drags, gone after 72, long before the page turns, and comes back with the page or the spring. With Reduce Motion too, as the page's own fade.
- **Same rules as the buttons:** letting go calls the handler of the tab or back button. If that does not leave the page within 120 ms (a name still being sent, an order being placed), the content comes back. Off while the hole picker is open, during a hole in one or its coupon, while Join is typing, busy or accepted, under Order's sheets and scanner, and on Return balls while Order or Stats is over it.
- **Scrolling goes first:** the finger must move 12 sideways before it moves 10 up or down. Scores with 5 or more players turns only with its grid at the start; on the web it does not turn by swipe then, because the browser takes every sideways move there.
- **Not a pager:** the pages are a route, a layer and a state inside the round, so a pager would mean rebuilding the navigation.

### Fake data sets for breaking the UI (2026-12-29)

- **Four sets behind the fakes:** `demo` (the default), `worst`, `empty` and `one` (`src/backend/fake-data/`). A set holds the menu, the venue's history, the leaderboard's field and, if it needs one, the round's seats and strokes; screens never know which is on. Every worst name is one a guest can type (`cleanName`).
- **Turning one on:** `EXPO_PUBLIC_FAKE_DATA=worst` when Metro or a build starts, or Fake data in the dev panel, which starts a new visit and a new round. The panel's pick is kept across reloads; the variable wins over it. Both live in the fake backend, so a build with a real one has neither.
### Order after the worst-case pass (2026-12-29)

- **A placed order keeps its own names, prices and pictures** (`PlacedLine`), so a menu change never drops the open tab or rewrites a receipt. Only the order still being made follows the menu.
- **At most 99 of one item** (`MOST_OF_ONE`); the + is off there.
- **The menu says "Free" only while coupons cover every one of that item in the order.** A drink that costs nothing uses no coupon.
- **The closed tab counts its orders without "this round":** a tab can span several rounds.
- **Category tabs** keep equal columns while every label fits; more or longer ones get columns as wide as their labels, and the row scrolls sideways. No tabs with one category.
- **Amounts, table numbers and card digits are never cut.** Prices on the cards and the words in Your order's two tiles shrink to fit; other long words wrap. A 320 screen gets no design of its own, only a smaller picture on the cards.
- **Names take one line on Your order** (owner, 30 Dec 2026: two lines don't look good), with a smaller picture (48, the menu's is 72) so more of the name fits; a longer one ends in "…", as on the menu. Receipts, the tab and the placed order show full names.
- **A long tab or receipt** keeps its total in sight under the list, fades the edge that hides more, and Your tab opens at the newest order.
- **An open tab can be reached and paid without a menu** (empty, or not loaded).
- **A tab that costs nothing** says "Nothing to pay so far." and "Thank you! Nothing to pay."
- **A card past its expiry month is refused** in the form only: a saved card or open tab outlives its card's date.
- **The first one added gave the stepper no room:** the words stayed under the − until the second. They give way at once again, as designed.

### Worst-case pass: join, pick, stats (2026-12-29)

The 13 mini's design is unchanged; these only show with bad data, a bad connection, large text or a short or narrow screen.

- **Join's message takes the scan line's place** where fewer than 56 are left under the boxes (it lay over the nav). While typing, a short screen gives up the gaps, then 4 of Try again's height, so the button stays clear of the number pad.
- **A scanned or linked code the round could not be reached with is kept**, as a typed one: Join goes to its typing state with the code in the boxes and Try again. A new receipt link replaces it.
- **A camera refused in the browser** says so in the window, and a tap asks again: a browser has no Settings to open (`CameraAccess` `blocked`; Order's table scanner too).
- **Pick your ball with every ball taken** sends the guest to the group or the desk instead of asking for a tap.
- **Your name's ball shrinks** when the keyboard leaves too little room, keeping 8 to the header and to the title.
- **Stats leaves out a round the desk ended early:** one ball short of the last hole and the round is not kept.
- **Course names stay under about 14 letters** to fit Stats' title at 375 (179 wide); a longer one ends in "…" there and takes two lines in the course menu.

### Worst-case pass: round and results (2026-12-29)

- **One line that must fit is drawn smaller, not cut:** `FitLine` holds the winner's headline, the live label and the scorecards' headline, on both platforms.
- **Text grows with the phone's text size to at most 1.2** (`maxFontScale`) unless a text sets its own cap. Chart axes, chart labels, "TOT" and the shared scorecards don't grow.
- **Names in a right-to-left script** stand on the left as every name does, and are isolated inside a sentence (`copy/isolate.ts`) so the words and numbers around them keep their order.
- **A leaderboard with nobody else on it claims no win:** "First group here", "in the last 30 days". One that failed to load says so and offers Try again.
- **An initial the ball font can't draw** (Arabic, emoji) gives the ball the venue's logo.
