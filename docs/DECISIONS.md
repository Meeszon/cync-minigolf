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

**Resume:** the round service holds the round. The app saves the join code, and on relaunch it reconnects and returns straight to the current state. In the simulator the round lives on the device.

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

## Stack

| Concern | Choice |
|---|---|
| Framework | Expo, Expo Go first, then EAS builds to TestFlight |
| Routing | Expo Router |
| Animation | Reanimated 4 |
| Ball + effects | React Native Skia (ball is a 2D shader sphere) |
| Gestures | React Native Gesture Handler |
| Sheets | @gorhom/bottom-sheet |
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
