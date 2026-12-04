# Components

The parts the M1 screens share, read from All screens and the App walkthrough. Each screen is built from these; nothing is copied between screens. Every component reads its colours, type, radii and motion from the theme (`useTheme()`), never from constants of its own.

Where things live:
- `src/components/<group>/`: shared components.
- `src/screens/<screen>/`: the parts and logic only one screen has (e.g. the camera window).
- `src/app/`: thin routes that connect a screen to the round store and the router.

Screens: Join (Join a round), Pick (Pick your ball), Name (Your name), Group (Your group), Not started (Round not started), Round (In round), Scores, Fix (Fix a score), HIO (Hole in one), Results, Return (Return balls).

## Built (steps 4.1 to 4.3)

| Component | What it is | Variants and states | Screens | Where |
|---|---|---|---|---|
| `Screen` | The venue's ground behind the content: a plain view with a native gradient (drawn in the screen's first frame; the stack's backdrop is the same gradient), so a screen swap never shows a darker colour. | | all | `screen/screen.tsx`, `ground.tsx` |
| `ScreenHeader` | The header row: a round button each side, the page name (18/22) in between, 7 px under the safe area. In a Glide the title goes half as far and the buttons stay put. | A new title swaps in place with a vertical Glide, up or down (Your ball ⇄ Your name). Later: the Hole N / Scores switch, the hole stepper (Fix). | all | `screen/screen-header.tsx` |
| `RoundIconButton` | 44 px round button, venue tint fill and edge, 20 px icon. Press .95. | Now: tinted, disabled. Later: white "Done" (Fix). | all | `buttons/round-icon-button.tsx` |
| `PressableScale` | The shared press feedback: shrinks .97 (pills) or .95 (round buttons, keys), 160 ms ease-out; an optional pressed fill. No scale under reduced motion. | pill, round | every button | `buttons/pressable-scale.tsx` |
| `Icon` | The canvas's stroke icons (24-unit box). | help, profile, back, camera, scanQr, delete, pen, order, stats | all | `icon.tsx` |
| `BottomNav` | Order · centre · Stats at the bottom. Order and Stats follow the venue's features. Fades away (e.g. under the number pad). | Centre now: Join ring (dashed + plus). Later: Number ring (dashed 1 before the round; solid ring with the hole number rolling up in round; filled white on Scores). | Join, Not started, Round, Scores, HIO, Return | `nav/bottom-nav.tsx` |
| `CodeBoxes` | One box per digit, a dot when empty, a white ring on the box being typed in. | Shake on a wrong code. Accepted: boxes turn white 50 ms apart with a small pop, slide together and leave a white disc with a tick. | Join (later: Save my round's email code, M3) | `code/code-boxes.tsx` |
| `Keypad` | 3 × 4 number pad, 64 px keys; a pressed key fills faintly. | A left key (Join: back to the camera). | Join | `code/keypad.tsx` |
| Glide transition | The push between screens: the old content out 12 px against the way you go (140 ms), the new content in from 24 px (260 ms), overlapping: the router swaps at once, and both start on the new screen's first frame (the old content stays as it is until then, so the ground never shows alone); titles half as far; the ground and header buttons stay. The stack cross-fades the two screens for 260 ms (`glideStackOptions`), so the old screen stays under the new one, also when the router takes it away (held as a still picture). Join a round stays mounted under the round's screens (they are pushed; Back and leaving the round go back down to it with `dismissTo`), so Back to it is instant; it is made fresh while covered, and its camera pauses until it has glided in. Each route makes one with `useGlideScreen()`, wraps its screen in `<GlideProvider>`, moves with `go(dir, navigate)`; content sits in a `<GlideView>`. Dev `[timing]` log: mount, first new frame, last old frame, and the gap (negative = overlap). Reduced motion: opacity only. | forward, back | Join → Pick (with Name and Group) → Round placeholder, and back | `motion/glide-screen.tsx`, stack options in `app/_layout.tsx` |
| Motion helpers | `bezier` (motion tokens to Reanimated), `useTimeline` (timed steps, shortened under reduced motion), `useShake` + `shakeHaptic` (the one shake and its error buzz, for Join's code boxes and the name field alike), `glideIn` (Glide entering), `glideInY` / `glideOutY` (words swapping in place), `useGlideSwap` (a block swapping in place on one screen, up or down; an in-delay and in-duration stagger a list) and `GlideSwapView` (the same as a view, one per list item). | | all | `motion/` |
| `PrimaryButton` | White pill, 56 px, venue ink label (18/22), drop shadow. Press .97. | dimmed (45%; still takes a tap so the screen can say what is missing); label swap in place (old fades 100 ms, new 160 ms from 80). Later: 60 px tall (HIO). | Pick, Name, Group (later Not started sheet, HIO, Results, Return) | `buttons/primary-button.tsx` |
| `TitleBlock` | Heading (32/36) with an optional line under it (16/22, 85% white), centred, gap 12. | Later: a pill above it ("CONNECTED"). | Pick, Name, Group (later Results) | `screen/title-block.tsx` |
| `TextField` | 64 px field, radius 20, field fill, Lexend 600 20 (per venue); focused: darker fill and a 1.5 px 60% white inset ring (a layer switched on the UI thread, so focusing re-renders nothing). | error: a full 2 px white ring, a short line under the field, a shake (as the Join code boxes). The inline field of a player row is `PlayerRow`'s; both show focus with `useFieldFocus`. | Name (later Results Save) | `fields/text-field.tsx`, `fields/use-field-focus.ts` |
| `Toast` + `useToast` | Card-coloured note just above the primary button, radius 16, 14/20, max 300 wide; in from 8 px (280 ms), stays 2.6 s, fades (200 ms). VoiceOver reads it. | | Pick (taken ball, nothing picked, claim refused), Name (name not sent, ball not released) | `toast.tsx` |
| `SeatBall` | A flat ball in its seat on Pick your ball: a `FlatBall` with its label under it and the selection ring that closes onto it (fades in 200 ms from 1.08×, leaves in 120 ms). | free, taken (greyed out to 35%, label 60%, disabled for VoiceOver but a tap still explains), picked (ring, label 600), hidden under a 3D ball. Sizes 80 to 112. | Pick (later Return) | `ball/seat-ball.tsx` |
| `FlatBall` | The flat seat ball on its own small still canvas (the same `Ball` at rest), so a 3D ball lands on it without a jump. `seatMark` sets the mark's size against a Pick seat's (rows print it 21 on 40: 1.14; the 3D ball blends to it as it turns flat, `BallPose.seatMark`). | hidden (a 3D ball over it) | Pick (in `SeatBall`), Group (in `PlayerRow`) | `ball/flat-ball.tsx` |
| `PlayerRow` | 64 px card, radius 20: the seat ball (40), the name (600, 18/22) and a tag, or an inline name field (the ball's colour as placeholder, a pen while empty). Focus darkens the card and shows the thin inset ring on the UI thread. A screen may move its card, name and tag on their own (`cardStyle`, `nameStyle`, `tagStyle`). | joined (light fill, tag "You", "Joined", or "Joining" while a friend who has the ball has not typed a name yet); field (dark fill); `filled` (a named field during the round looks joined); ball dimmed to 45% (open seat with no name); arrival (a field turning joined: name and tag in from 4 px, 450 ms; the ball up to full, 300 ms). | Group (later Group during the round) | `players/player-row.tsx` |

Ball art: `preloadBallArt` (shader, prints, dimple map, made once while Join a round is up) and `BallWarmup` (one tiny ball drawn on Join so the GPU has the shader ready) keep Pick your ball from waiting on them. `[timing]` lines in the Metro log (development only) show how long each step takes.

Screen-only:
- `src/screens/join/`: `ScanWindow` (camera window, Enable camera, the corners closing on a QR) and the Join flow (`join-flow.ts`, `use-join-flow.ts`).
- `src/screens/pick-ball/`: Pick your ball, Your name and Your group are one screen on one ground (as on the walkthrough, whose Your name artboard holds Your group too), so the ball can rise from its seat into Your name, roll on into your seat on Your group, and rewind back. The flow (`pick-flow.ts`, `use-pick-flow.ts`), the seat grid and spots (`seat-layout.ts`, the same grid as Your group's), the 3D hero ball (`use-hero-ball.ts`: rise and spin, sway, rise back; Back releases the ball; into and out of your seat on Your group) and the colour ring that closes onto the picked ball as it turns 3D (`colour-ring.tsx`).

- `src/screens/your-group/`: Your group's rows (`group-flow.ts`: you first, friends who joined or are joining, open seats; what leaving a field sends (same names are allowed); Return to the next empty seat), naming open seats (`use-group-names.ts`), and the list with its choreography and keyboard lift (`group-list.tsx`).

## To build, in the order the screens need them

| Component | What it is | Variants and states | Screens | Where |
|---|---|---|---|---|
| `TextButton` | A quiet button: label only (48 px), or a soft pill. | link, soft | HIO, Results | `buttons/text-button.tsx` |
| `Pill` | Small rounded label: white with ink caps (12 px), or tinted. | caps, score, "You" tag, vs par | Group, Round, Scores, Results | `pill.tsx` |
| `Sheet` | Bottom sheet on the venue's sheet gradient over a 50% scrim (@gorhom/bottom-sheet). | instruction video, Your group in a round, Save my round (caps), close warning | Not started, Round, Results | `sheet/sheet.tsx` |
| `TeeCircle` | The dashed tee circle the first ball rolls onto; the (i) that brings back the video. | waiting, ball landing | Not started | `screens/not-started/` |
| `RankList` | The ranking: one row per ball, the highlight gliding to the active ball. | in round; leaderboard (Results) | Round, Results | `ranking/rank-list.tsx` |
| `ScoreGrid` | The heat grid of strokes per hole, scrolls sideways from 4 players. | reading, fixing (Fix: cells take a stepper) | Scores, Fix | `scores/score-grid.tsx` |
| `HoleStepper` | Previous / next hole beside the title. | | Fix | `screen/` (header variant) |
| Hole in one moment | The coupon ticket (first of the round) or "Hole in one!" in the player colour. | first, later | HIO | `screens/hole-in-one/` |
| Podium, against-par chart | The Results pages. | | Results | `screens/results/` |
