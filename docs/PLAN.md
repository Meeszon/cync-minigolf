# Plan

Builds on `DECISIONS.md` (what and why) and `CONTEXT.md` (the domain words). Each step ends in something you can run.

## M1: the core loop on your phone

### 0. Foundations
- Expo app (latest SDK) with Expo Router, strict TypeScript, ESLint, Prettier and Jest.
- The venue layer: the `Venue` type (brand, rules, features), configs for CYNC, PAR and Tap Ins, a theme provider, and fonts per venue.
- Runs in Expo Go on the iPhone 13 mini: an empty app shell that switches between venues.

### 1. Spike: the ball
- The Skia shader sphere in every state the designs use: idle, spin, roll, sway (logo forward), flight, and clipped by the cup.
- Up to 6 balls on screen at 60 fps on the 13 mini.
- This comes first because it is the biggest technical risk. If the 2D shader can't carry the designs, we find out before the screens depend on it.

### 2. Domain core (test-first)
- Types: `Course`, `Hole`, `Round`, `Ball`, `Player`, and the events from the contract.
- One pure function from events to game state: whose turn, the active ball, strokes per hole, totals, vs par, ranking, hole in one, the cap, round end.
- Covered by unit tests for every rule in `CONTEXT.md`. This is the part that has to be right.

### 3. Round service and simulator
- A `RoundService` interface: join by code, subscribe to events, send a score fix or a name.
- `SimulatorRoundService` with autoplay at 1×, 5× and 20×, simulated phones joining, and the made-up 18-hole course.
- A Zustand store fed by the service, with the join code saved so the app resumes after a relaunch.
- The dev panel, left out of production builds. It includes the venue switch.

### 4. Screens, in flow order
For each screen: build it against the All screens artboard, take the motion from the App walkthrough, then check it on the 13 mini.
1. Join a round: camera off, camera on (QR), typing the code (shake on a wrong code)
2. Pick your ball → Your name (rise and spin, sway)
3. Your group: friends drop in live, open seats, naming
4. Round not started, with the instruction video sheet
5. In round: the ranking, the highlight gliding to the active ball
6. Scores: the heat grid, swiping sideways from 4 players
7. Fix a score
8. Your group during the round
9. Hole in one: the first of the game (coupon) and any later one
10. Results: podium → against par → leaderboard
11. Cleanup pass, before Return balls (done 7 Dec). The app must look and behave the same.
    1. Delete dead code: `app/dev/ball.tsx` and its dev-panel link, `ScoreGrid`'s unused `renderCell`.
    2. Shared helpers in one home: `ballColors` and `colorsOf` in `domain/ball-colors.ts`, `cleanName` and `NAME_MAX_LENGTH` in `domain/player-name.ts`; screens no longer import these from each other, and the simulator no longer imports from `components/`.
    3. Comments: name the *what*; comment only a non-obvious *why*, in a line or two. No spec values, artboard names, dates or history in code; spec prose goes to `docs/screens/`. Keep `OPEN:` markers. Target under 8% comment lines.
    4. Split `screens/round/round-screen.tsx` (header, hole view, player list, scores layer, geometry hook); `RoundScreen` under 150 lines.
    5. Simplify `screens/round/hole-in-one/hole-in-one-layer.tsx`: named steps instead of bit flags, parts in their own files.
    6. Dev code out of product files: drop `[timing]` traces, split the simulator's dev controls from the service, thin routes (`app/round.tsx`'s end-of-round logic into the screen).
    7. Split `theme/tokens.ts`: shared tokens stay, each screen's measurements move next to the screen.
    8. Shorten `docs/COMPONENTS.md` to one line per component.
12. Return balls
13. Core loop polish (owner's phone notes, 7 Dec):
    1. Help: every "?" opens a short help sheet for the screen it is on (caps label, a few lines).
    2. The top-right button is there between joining the group and the round starting.
    3. Join: the camera is not on by default once permission is given; "Type the 4 digits" fits on one line; its top-left is a chevron back.
    4. Results: a chevron back on against par and the leaderboard; × asks first, in a sheet.
    5. Your name: spin the ball with a finger, as in the walkthrough.
14. A turn starts on the tee (owner, 8 Dec):
    1. Rule and simulator: the ball up is in play once it is on the tee; early and other balls, the stroke fallback; autoplay and the dev strip put balls down.
    2. Screen and motion: who's up with an empty spot while waiting, the roll in once the ball is on the tee. Built (phone check pending).

### 5. M1 done when
- A whole round autoplays from Join to Return balls on the 13 mini, with no dev-panel help.
- A Maestro flow plays a full simulated round in CI.
- `docs/OPEN.md` lists every point where the design or the rules are still open.

## M2: Order and Stats
- Order (built 8 Dec, phone check pending; `docs/screens/order.md`): menu, Your order, the tab (open, add, close with one tip), cards, receipt, the coupon, and ordering to a table. All on a fake checkout; an EAS dev build once real payments come in.
- Stats (built 14 Dec, phone check pending; `docs/screens/stats.md`): Course stats only, outside a round (owner, 14 Dec): from Join's nav and Return balls' nav. The three numbers, Today / Week / Month and the rank rail with your group once its round is over. No Hole stats and no strip (they belong to a round). Data: a generated venue history, seeded by date, plus this phone's own finished rounds.

## M3: Share (done, pulled forward)
- The share scorecards (image capture and the share sheet): built ahead of M2 (owner, 8 Dec; `docs/screens/share.md`). Nothing else is left in M3: there is no Profile and no Save my round (DECISIONS).

## M4: production-ready front end (owner, 15 Dec)

The app ships as an iOS App Clip (everything in it) plus a web app for everyone else (DECISIONS › Platforms), taken over by OWOW developers who mostly work with AI. Behaviour and look stay the same throughout.

1. Spikes: the app on Expo web (what breaks, sizes); the App Clip's size against Apple's limit and how to build it with Expo.
2. Audit: dead code, duplication, import boundaries, oversized files, hard-coded strings, fakes, missing production basics.
3. Cleanup, unattended, one committed step at a time:
   1. `AGENTS.md` (read by every AI tool; `CLAUDE.md` points to it): where things go, naming, rule of two, comments.
   2. Lint import boundaries (screens never import screens, components never import screens, `domain/` pure), `knip` (dead code), `jscpd` (duplication), a file-size warning.
   3. Structure: rule of two (shared code in `components/`, never copied, generic), screen folders past ~25 files split by part, the same file roles in every screen.
   4. Text in one English catalogue behind a translation layer; money, numbers and dates formatted by locale.
   5. Every fake behind one seam (round service, checkout, stats history, coupon prize), so the real backend plugs in without touching screens.
   6. Production basics: an error boundary, loading, offline and error states, accessibility pass.
   7. Web fixes from the spike; App Clip size work.
   8. A pre-commit hook runs typecheck, lint, knip, jscpd and the tests; nothing failing gets committed.
4. One phone check and one web check at the end.

## Later features (not designed yet)
- Switching balls: a player moves to another ball after picking one.

## Before the first store release: one app per venue
- An EAS build profile for each venue, with its own name, bundle id, icon and splash screen, and the venue fixed.

## After M3: the real backend
- A multi-phone relay that implements the same `RoundService` contract, then the real sensors.
