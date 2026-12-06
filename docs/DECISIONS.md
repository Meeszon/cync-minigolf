# CYNC Minigolf app: decisions

## Goal

An iOS-only React Native app, rebuilt from the ground up. The designs are the spec for visuals and motion; prototype code is not reused.

## Design reference

Cync Minigolf Screens (design canvas): https://claude.ai/artifact/F5qm6bSVjFMV9GeuN5EtT9

Design tokens come from the designs themselves: colours, gradients, type, radii and spacing are read from All screens and the App walkthrough per venue. The older `design-tokens.json` is out of date and not used.

Joining a round: scan the QR on the receipt (4-digit code as fallback). No Bluetooth.

## Data source

No backend exists yet. The app talks to a typed round-service interface, and we write the event contract ourselves. Until the real system exists, a local **simulator** sits behind that interface and fires realistic events (joins, strokes, turn passes, hole in one, round end), so a full round can be played on the phone with no hardware. Later the real backend replaces the simulator behind the same interface, and the contract becomes the spec handed to whoever builds it.

**Event contract (draft):** `ballAtTee(hole, ball)`, `stroke(hole, ball)`, `ballHoled(hole, ball)`, `scoreFixed(hole, ball, strokes)`, `playerJoined(ball)`, `playerReleased(ball)`, `playerNamed(ball, name)`, `roundEnded`. Raw events plus the course, nothing derived: the app computes the turn, scores and rankings with pure functions, so one set of rules runs on the simulator and on the real backend.

**Simulator controls:** the simulator plays a believable round by itself (gaps between strokes, an occasional hole in one or cap) at 1×, 5× or 20× speed. A hidden dev panel lets you step in: stroke or hole a ball, put a ball on a tee, jump to a hole, force a hole in one, end the round. The dev panel is left out of production builds.

**Resume:** the round service holds the round. The app saves the join code, and on relaunch it reconnects and returns straight to the current state: the round's screen if this phone had gone on to the round (Join the round on Your group; saved too), otherwise Your group. In the simulator the round lives on the device.

**One phone in M1:** other players' phones joining are simulated. A real multi-phone relay is the first piece of the real backend and comes after M1.

## White label

One codebase. No forks. Everything that differs between venues lives in a **venue config** (see `CONTEXT.md`):
- **Brand:** colours and gradients, display and body fonts with their letter-spacing, logo marks, app name and icon.
- **Rules:** the stroke cap. The course and its par come with the round from the round service, so a venue can run more than one course.
- **Features:** Order, the coupon and Stats, each on or off.

Screens never hard-code a colour, font or rule; they read them from the current venue. A real layout difference becomes a feature flag or a small component per venue, never a copied screen. All three designed venues (CYNC, PAR, Tap Ins) are built from M1 on, and the dev panel switches between them.

**Shipping:** each venue will eventually be its own App Store app, with its own name, icon and store page, built from the same code with one EAS build profile per venue. The venue stays data that the app reads, so one shared app would also work without a rewrite.

## Audience and devices

- **US audience, English only.** No i18n library. Use US formats: dollars, dates and so on.
- **Test phone: iPhone 13 mini** (375×812 points), narrower than the 390×844 designs. Layouts flex to the width, and the 13 mini is the device to check against.
- **Expo Go for M1.** Move to an EAS dev build when something needs one (likely payments in M2).

## Group model

The terms are in `CONTEXT.md`. In short: phones are optional, there is one player per ball, all phones share one game state, and there is no host. Any phone can fix any score.

## Scope and milestones

1. **M1, core loop**: Join → Pick ball → Your name → Your group → Round not started → In round → Scores → Fix a score → Hole in one → Results (podium, against par, leaderboard) → Return balls. Runs against the simulator, fully animated, on a real phone.
2. **M2, Order and Stats**: Order is the full flow with a fake checkout. Stats uses the version on the All screens page and App walkthrough (Hole stats and Course stats); the "Stats (ideas)" page is not the spec.
3. **M3, Share and Save my round**: the UI, with stubbed auth until there is a backend.

**Out of scope:** Side bet (scrapped), and the BLE version page (dead for now).

**Spec source:** the "All screens" page and the App walkthrough are the design, and nothing else is. The other pages (ideas, Hole in one, BLE) are where options get explored. A decided option is moved into All screens and the walkthrough, so code never reads the other pages.

**Motion reference:** the App walkthrough's own code. Durations, easings and sequencing are read from it and rebuilt in Reanimated; the prototype code itself is not ported.

**When a design changes:** the user says which screen changed, and that artboard is read again and the code updated. There is no automatic syncing.

## Game rules (decided 2026-12-04)

- **Turn order:** hole 1 goes round in group order. The order the balls first played hole 1 in is kept on every later hole. A ball that never played hole 1 goes after the others.
- **Ties** are just ties: tied players share a place (1, 1, 3), with no tie-break.
- **Hole in one:** only the sensors make one. A fix to 1 doesn't create one, and a fix away from 1 takes it back. A coupon already given stays given.
- **Ball in the cup with no stroke counted:** it counts as 1 stroke, and so as a hole in one.
- **Skipped hole:** it stays at 0 and doesn't count towards the total or vs par until someone fixes it, which players will usually do later.
- **Round start:** any sensor event starts the round.
- **One ball per phone:** a phone claims one ball. Until the player goes on from Your name the choice is not locked in: Back from Your name releases the ball (an open seat again), so the player can pick another. Switching balls during the round is a later feature (not designed yet).
- **Joining late:** a phone may join a round that has already started. It goes through every step (Join, Pick your ball, Your name, Your group) like any other; nothing skips them.
- **Same names:** two players may have the same name. The app does not check names against each other.
- **Phone identity:** the app makes up a phone id once, keeps it, and sends it when joining. The round service uses it to check claims and names, and to give a relaunched phone its ball back. The real backend takes this into its contract.
- **Round end:** when every ball has finished the last hole, or when the round service sends `roundEnded`. It sends that when the balls are returned, or when the desk ends the round by hand.

**Your group during the round (step 4.8, 2026-12-06):**

- **A page, not a sheet.** The walkthrough opens it as a page over the round that glides in like a push and back out on close, with the round underneath. Built as its own route (`/group`) pushed over `/round` with the app's Glide, so the round screen stays mounted and keeps up with the game, and the motion is the one every screen change already uses (the stack's 260 ms cross-fade carries the header icons and the nav; the walkthrough's in-circle icon swap is not rebuilt).
- **Your own name is a field mid-round** (CONTEXT › Names: a phone edits its own player's name and the open seats'). A friend who joined on their own phone stays locked.
- **An emptied field keeps its old name** during the round (the walkthrough's rule), unlike the onboarding Your group, where an emptied open seat gets its colour back (OPEN: Emptied names). Same names stay allowed, so there is no "Taken".
- **The round goes on underneath.** A hole in one while the page is up skips its moment (as on Scores), and Results waits until the page is closed (as with Fix a score open; OPEN: Your group open at the round's end).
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
| Sheets | Our own `Sheet` on Reanimated (decided 2026-12-04, step 4.4): the designed sheets are floating cards with fixed timings and no drag, so @gorhom/bottom-sheet would only add weight. Revisit if a sheet needs dragging. |
| QR scan | expo-camera |
| Styling | A venue theme (shared tokens plus each venue's brand, read from the designs) provided through context, with StyleSheet |
| White label | Venue config, plus one EAS build profile per venue (`app.config.ts`) |
| State | Zustand (TanStack Query once there is a backend) |
| Haptics | expo-haptics |
| Quality | Strict TypeScript, ESLint, Prettier |
| Tests | Jest + React Native Testing Library, Maestro |

**Why 2D for the ball:** it is always seen face-on, a shader covers every design (spin, roll, flight, flat-to-3D, cup clipping), and up to 8 balls on screen stay cheap. Add three.js only if a design needs a real 3D scene.

**Ball decisions after the step 1 spike (2026-12-04)**, checked on an iPhone 13 mini in Expo Go at 60 fps:

- **In round dial:** every ball on the dial is a 3D shader `Ball`, and they all roll together when the turn passes (3 to 4 at once), as designed.
- **Drag to spin on Your name:** this is not a player feature. In the walkthrough it only stands in for the sensors, so the animations can be tried without them. The app does not ship it.
- **Seat balls** (Pick your ball, Your group, Return balls): drawn with the same `Ball` at rest, so the 3D ball lands in its seat without a jump.

**Ball fixes after the In round phone test (2026-12-05):**

- **The print faces you when a dial ball rests.** The dial sees its balls a little from above (pitch 0.35, the walkthrough's dial pitch), but its poses only set the rest pitch and left the pitch at 0, so the two never cancelled and every ball rested with its print 0.35 rad (20°) above the middle, turned up and away. The dial's poses now carry the same pitch as their rest pitch (`restingPose` does it by default), so a resting ball shows its count or logo straight on. The view from above stays: a ball still spins about an axis leaning towards you, so a rolling print curves up towards the sides. Durations, easings and the roll are unchanged.
- **Numbers on the ball in the venue's display font.** The putt count or initial on a ball is set in the venue's display font: Unbounded 800 for CYNC and PAR (as the walkthrough draws it), New Kansas Bold for Tap Ins (its Fraunces stand-in when the licensed file is not linked). The walkthrough printed Unbounded for every venue only because its Tap Ins font swap did not reach the canvas. The face is the display typeface's `ballFace`, or else its 700 face. One size (380 on the 512 print) fits all three: measured, their digits stand 273 to 309 tall and Unbounded's are the widest; a glyph whose ink is wider than 90% of the print (Unbounded's W) is drawn smaller. Each face is loaded once and kept, so a venue switch only loads a new face; if a face fails to load, the balls show the venue's logo.
- **Initials centred in every venue's font (`CentredGlyph`).** The initial on a ball dot was set 12/12, but every display face's natural line is taller (ascender − descender: Unbounded 1.24 em, New Kansas 1.228, Fraunces 1.233, i.e. ~14.8 pt at 12). With a lineHeight below that, React Native on iOS skips its centring baseline offset (`RCTApplyBaselineOffset` bails out) and TextKit squeezes the line, so the letter lands where that font's ascender and descender put it, not in the middle. Tap Ins' fixed tracking also added 0.42 pt after the letter, pushing it left. `CentredGlyph` keeps the style's font and size but sets no lineHeight (the font's own line box), no letter-spacing, and moves the capital's ink onto the box's centre by (−descender − ascender + capHeight) / 2 em, from each face's hhea and OS/2 metrics (`src/theme/fonts/font-metrics.ts`, checked against the font files by a test). At 12 pt: Unbounded 0, New Kansas Bold +0.10, Fraunces −0.14, Lexend −0.30, Hanken Grotesk 0, Area Normal +0.48. Advance-centred horizontally (no per-letter ink nudge).
- **Number ring centred in every venue's font (`centredNumberStyle`, `numberNudge`).** The hole number in the nav's ring sat low on the phone, for the reason the initials did: it was set 20/20, under every display face's natural line (Unbounded 24.8 pt at 20), so iOS dropped React Native's centring offset. Its tracking also went after the last digit (−0.5 in Unbounded, Tap Ins' fixed 0.7), shifting it sideways. The ring now sets no lineHeight (the font's own line box), moves the digits' ink onto the box's centre from the face's metrics (the capital's offset: every display face's digits are lining and, measured from the font files, their flat tops stand within 0.15 pt of the cap height at 20 pt; Unbounded 0, New Kansas Medium +0.09, Fraunces −0.23), keeps the tracking between digits and makes up for the trailing half (half of it back). The walkthrough's `NB_OPTICAL` nudges were measured in a browser on digits centred in their line box with the trailing tracking still there, in Unbounded 500: they stay for Unbounded (CYNC, PAR; with the browser's trailing half-space put back, the net nudge is the table's own) and are not used for Tap Ins, whose digits are geometrically centred. The rolling column is unchanged (each number centred in its own 50-tall cell). Checked by tests against the font metrics.

**Scores (step 4.6, 2026-12-06):**

- **On the round's screen.** Scores is not a route: the hole and the card stay mounted on one ground and swap with the Glide (the walkthrough's `glideView`), the header title and the Number ring as the switch, only once the round is on.
- **Places count settled holes only (`settledRanking`).** The walkthrough ranks on the holes everyone has finished ("so going last never puts you ahead"). The domain now gives a second ranking, over only the holes every ball is done with, so the screen still counts nothing. Ties share a place, so before any hole is settled everyone is "1st". Vs par in the totals is the ball's own (`vsPar`, its counted holes, the current one once it is done).
- **Sideways scroll is a native scroll view** (1:1 with the finger, momentum, rubber band), resting on a column (iOS `snapToOffsets`). The edge fades are a `MaskedView` (`@react-native-masked-view/masked-view`, part of Expo Go), so they work on every ground and over the box; each fade follows the finger over its own length instead of switching at 2 px.
- **After the first phone check (2026-12-06):** the title switch takes the wider title's width (measured), so the chevron stays put and clears "Scores" by the designed 4; the band's piece behind the hole number shows only while the tiles are at the start (gone within 4 points of scroll either way, the bounce included, with the finger), and the band's left end rounds like its right in step, so it never looks cut off; the heads and the totals ("TOT" included, which now scrolls with them) run to the card's left edge, and only the tiles stop at the hole numbers.
- **Rows close up on shorter phones.** On the 13 mini the 18-hole card is 35 too tall; its rows go from 23 to 21 (tiles stay 18). Never closer than 2 over a tile; past that the card scrolls up and down.
- **Tiles:** a skipped hole (left with no strokes) is an empty tile until fixed; a ball the sensor counts out of turn shows a playing (dashed) tile; a fixed score keeps its dot (from `fixed` in the game state).
- **A hole in one while Scores shows** skips the step 4.9 placeholder note (CONTEXT: the moment plays only on the hole view).

**Fix a score (step 4.7, 2026-12-06):**

- **On the hole view, as the walkthrough.** The pen opens an edit view in place (× · ‹ Hole N › · ✓, the intro where the dial was, − count + per row). From Scores the pen glides back to the hole. Scores' `renderCell` stays unused.
- **A draft until Done.** − and + change a draft on this phone; ✓ sends each changed score as its own `scoreFixed` through the round service, and the screen shows it once the event comes back. × sends nothing. The draft is kept per hole while open.
- **A fix to 0 while the ball is playing the hole.** The walkthrough lets the live ball go down to 0 (a stroke counted by mistake). The domain now takes a fix to 0 only while the ball is still on that hole and not done; a finished hole keeps at least 1. The service sends 0 on and the game decides, so the backend need not know.
- **Limits:** done holes 1 to the cap (a skipped hole from a dash to 1); the hole being played 0 to the cap; holes not played yet cannot be fixed; ‹ › reach the first hole to the one being played. Done holds every draft to the limits as they are when it is tapped.
- **The game goes on underneath.** Steppers nobody touched follow the game; a stepper changed here keeps its number. A hole in one while open skips the placeholder moment (as on Scores).
- **Results waits for an open fix.** When the round ends with Fix a score open, Results comes 900 ms after it closes, so a fix to the last hole is not lost.
- **One fade rule for the swap** (`useFadeSwap`): out 200 ms CSS ease-out, in 280 ms on `out`, the editor's parts 60 ms later; the walkthrough's instant header and row swaps cross-fade the same way.
