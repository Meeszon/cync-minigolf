# Components

The parts the M1 screens share, read from All screens and the App walkthrough. Each screen is built from these; nothing is copied between screens. Every component reads its colours, type, radii and motion from the theme (`useTheme()`), never from constants of its own.

Where things live:
- `src/components/<group>/`: shared components.
- `src/screens/<screen>/`: the parts and logic only one screen has (e.g. the camera window).
- `src/app/`: thin routes that connect a screen to the round store and the router.

Screens: Join (Join a round), Pick (Pick your ball), Name (Your name), Group (Your group), Not started (Round not started), Round (In round), Scores, Fix (Fix a score), HIO (Hole in one), Results, Return (Return balls).

## Built (step 4.1)

| Component | What it is | Variants and states | Screens | Where |
|---|---|---|---|---|
| `Screen` | The venue's ground behind the content. | | all | `screen/screen.tsx` |
| `ScreenHeader` | The header row: a round button each side, the page name (18/22) in between, 7 px under the safe area. | Now: plain title. Later: a title that crossfades (Your ball, Your name, Your group), the Hole N / Scores switch, the hole stepper (Fix). | all | `screen/screen-header.tsx` |
| `RoundIconButton` | 44 px round button, venue tint fill and edge, 20 px icon. Press .95. | Now: tinted, disabled. Later: white "Done" (Fix). | all | `buttons/round-icon-button.tsx` |
| `PressableScale` | The shared press feedback: shrinks .97 (pills) or .95 (round buttons, keys), 160 ms ease-out; an optional pressed fill. No scale under reduced motion. | pill, round | every button | `buttons/pressable-scale.tsx` |
| `Icon` | The canvas's stroke icons (24-unit box). | help, profile, back, camera, scanQr, delete, order, stats | all | `icon.tsx` |
| `BottomNav` | Order · centre · Stats at the bottom. Order and Stats follow the venue's features. Fades away (e.g. under the number pad). | Centre now: Join ring (dashed + plus). Later: Number ring (dashed 1 before the round; solid ring with the hole number rolling up in round; filled white on Scores). | Join, Not started, Round, Scores, HIO, Return | `nav/bottom-nav.tsx` |
| `CodeBoxes` | One box per digit, a dot when empty, a white ring on the box being typed in. | Shake on a wrong code. Accepted: boxes turn white 50 ms apart with a small pop, slide together and leave a white disc with a tick. | Join (later: Save my round's email code, M3) | `code/code-boxes.tsx` |
| `Keypad` | 3 × 4 number pad, 64 px keys; a pressed key fills faintly. | A left key (Join: back to the camera). | Join | `code/keypad.tsx` |
| Motion helpers | `bezier` (motion tokens to Reanimated), `useTimeline` (timed steps, shortened under reduced motion), `useShake`, `glideIn` (Glide entering). | | all | `motion/` |

Screen-only: `ScanWindow` (camera window, Enable camera, the corners closing on a QR) and the Join flow (`join-flow.ts`, `use-join-flow.ts`) in `src/screens/join/`.

## To build, in the order the screens need them

| Component | What it is | Variants and states | Screens | Where |
|---|---|---|---|---|
| Glide transition | The view swap: old content out 12 px against the way you go (140 ms), new in from 24 px (260 ms from 80 ms), titles half as far; the ground stays. For now a fade plus `glideIn` stands in. | forward, back; vertical (in-place swaps) | every push | `motion/` + the stack in `app/_layout.tsx` |
| `PrimaryButton` | White pill, 56 px, venue ink label (18/22), drop shadow. Press .97. | disabled (no ball picked yet); label swap in place (old fades 100 ms, new 160 ms from 80); 60 px tall (HIO) | Pick, Name, Group, Not started sheet, HIO, Results, Return | `buttons/primary-button.tsx` |
| `TextButton` | A quiet button: label only (48 px), or a soft pill. | link, soft | HIO, Results | `buttons/text-button.tsx` |
| `TitleBlock` | Heading (32/36) with an optional line under it (16/22, 85% white), centred, gap 12. | with a pill above it ("CONNECTED") | Pick, Name, Group, Results | `screen/title-block.tsx` |
| `TextField` | 64 px field, radius 20, field fill; ring and darker fill when focused. | inline in a player row (open seat); taken name | Name, Group, Results (Save) | `fields/text-field.tsx` |
| `Pill` | Small rounded label: white with ink caps (12 px), or tinted. | caps, score, "You" tag, vs par | Name, Group, Round, Scores, Results | `pill.tsx` |
| `Toast` | Card-coloured note near the bottom, radius 16, 14/20; fades in and out. | | Pick (ball taken), Group | `toast.tsx` |
| `SeatBall` | A flat ball in its seat (same `Ball` at rest), with the selection ring that closes onto it. | selectable, taken, picked; sizes 40 (rows) to 100 (Pick) | Pick, Group, Return | `ball/seat-ball.tsx` |
| `PlayerRow` | 64 px card: seat ball, name (600, 18/22), a tag; an open seat holds a field. | joined, open seat, naming, you | Group, Group during the round | `players/player-row.tsx` |
| `Sheet` | Bottom sheet on the venue's sheet gradient over a 50% scrim (@gorhom/bottom-sheet). | instruction video, Your group in a round, Save my round (caps), close warning | Not started, Round, Results | `sheet/sheet.tsx` |
| `TeeCircle` | The dashed tee circle the first ball rolls onto; the (i) that brings back the video. | waiting, ball landing | Not started | `screens/not-started/` |
| `RankList` | The ranking: one row per ball, the highlight gliding to the active ball. | in round; leaderboard (Results) | Round, Results | `ranking/rank-list.tsx` |
| `ScoreGrid` | The heat grid of strokes per hole, scrolls sideways from 4 players. | reading, fixing (Fix: cells take a stepper) | Scores, Fix | `scores/score-grid.tsx` |
| `HoleStepper` | Previous / next hole beside the title. | | Fix | `screen/` (header variant) |
| Hole in one moment | The coupon ticket (first of the round) or "Hole in one!" in the player colour. | first, later | HIO | `screens/hole-in-one/` |
| Podium, against-par chart | The Results pages. | | Results | `screens/results/` |
