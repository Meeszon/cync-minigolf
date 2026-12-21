# Pick your course

PAR only: the player picks one of the venue's two courses, swiped as floating islands, before Pick your ball. The pick is a preview, not a lock: the round plays the course whose tee a ball lands on (DECISIONS › PAR: the course follows the tee). Built from the board `PickCourse` (canvas, chosen 7 Dec "F8b") as transcribed in the brief of 14 Dec. Sizes are the artboard's (390 × 844), measured from the header's bottom (98) where they sit under it.

## Getting there

- After Join when the venue has courses (`course-flow.ts`, `firstPickRoute`); a resumed or dev-joined round pushes it under Pick your ball once this round has a pick or this phone holds a ball, and lands on it otherwise. Other venues go straight to Pick your ball.
- Close (the X, top left; owner, 21 Dec: was a Back chevron) leaves the round to Join, once the screen has gone (as Pick your ball's Back did). In a day pass's next round (this phone's ball claimed and named, not yet on to the round; `inNextRoundSetup`) it glides back to Return balls instead, showing the round now in hand, whose Play another round glides here again without asking for another round (owner, 21 Dec). Pick your ball's Back now glides back here.
- Play Fern / Play Slate keeps the pick (`courseStore.pick`) and glides on to Pick your ball; in a day pass's next round, where this phone's ball is already claimed and named, it glides straight on to the round (entered, not started; `afterCourseRoute`).
- Return balls' Play another round (and Results' Home once another phone started it) glides here forward on a day pass, with only Join under it (`return-balls.md`). A relaunch before Play lands here alone. From then the whole app plays on that course's ground, and the round shows that course's holes and par, until a ball lands on a tee.
- A ball landing on the other course's tee (at the start or mid-round) moves the round, the ground (a 700 ms cross-fade) and the saved pick to that course; mid-round the round screen says "Playing Slate now". A pick made after a tee has decided changes nothing until the next tee.
- Opens on the round's pick: the course last picked in this round or played to by a tee, kept across a relaunch; a new round (another join code, or the day pass's next round) opens on Fern (owner, 21 Dec).

## The courses

In `src/venue/venues/par.ts` (sample facts; holes and par are counted from each course's `pars`, which the round plays):

| | Fern | Slate |
|---|---|---|
| Line | Our friendly course. Gentle slopes, good for a first round. | Our tricky course. Tight corners and long putts. |
| Skill · holes · par | 2 of 3 · 9 · 24 | 3 of 3 · 18 · 56 |
| Ground | #1F8559 → #186E49 (45%) → #0B3F29 | #2A5A70 → #20475A (45%) → #0E2433 |
| Ink · card | #166645 · #0F4E33 | #1E4558 · #163848 |
| Button fill · edge | rgba(80,220,150,.14 / .38) | rgba(120,190,230,.14 / .38) |
| Sheet (derived) | #239564 → #1D7E55 | #2F657D → #28566A |
| Cup edge · lip (derived) | #20724D · rgba(150,220,180,.35) | #284B5E · rgba(160,205,230,.3) |

Islands (owner, 18 Dec): `assets/courses/fern.webp`, `slate.webp`, 824 × 900, the owner's portrait cutouts cropped to the island and scaled onto one shared box (so both sit alike, bottom-aligned), about 3× their largest size on screen; WebP keeps them near 150 KB each for the App Clip. The island fills the box (`ISLAND_ART`).

## Layout

- Header 44 high at 54, 24 at the sides: Close (X), "Which course?" (owner, 15 Dec; the board says "Pick your course") (header 18/22), Help ? (opens the help sheet in the centred course's colours).
- Name and line from 130 (`TitleBlock`: title 32/36, −0.5; 12 gap; body 16/22 at 85%), 300 wide, centred.
- Carousel from 228, 332 high. The centred island is 90% of as big as fits whole (`islandGeometry`; owner, 18 Dec: a little smaller), centred in its room: the room is 292 high (from 20 in the carousel), unless that would make the island wider than the screen less 32 a side (20 peek + 12 gap). The side island shows its near 20 at the screen's edge. Slot (snap interval) = (screen + island) / 2 − 20. On 390 and 430: island 240 × 263; slot 295 on 390. A drop shadow 0 6 blur 6 at 22% black (iOS layer shadow, which follows the image's alpha).
- Dots at 576: 8 high, 8 apart, 8 wide (22 for the centred course), 40% → 100% white.
- Tiles at 616, 72 high, 24 in from the sides, 3 columns 10 apart, radius 20, 16% black: the label (`factLabel` 13/16, 70%) over the value (`factValue` 600 20/24, centred with `centredNumberStyle`), 4 apart, the pair centred. Skill is 3 pips, 11 across, 1.5 white ring, filled up to the skill.
- Button: the white pill 16 above the safe area, "Play Fern" in Fern's ink / "Play Slate" in Slate's.
- **13 mini (375 × 812):** the gap from the tiles to the button closes from 50 to 24, then the carousel and islands give up the rest (9 points: 323 and 283, so the island is 233 × 255).

## Motion

One value, `pos` = scroll x / slot, drives it all on the UI thread, 1:1 with the finger. For course i, d = i − pos, a = min(1, |d|):

- Island: translateX −sign(d) · a · drift, scale 1 − 0.5a about its centre, opacity 1 − 0.4a. drift = a quarter of the island's width (78 on 375), so a side island's near edge stays where it peeks.
- Name, line, tile values and the button's label: opacity max(0, 1 − 2|d|), translateX −28d (each course has its own copy, stacked).
- Dot: width 8 + 14 · max(0, 1 − |d|), opacity 0.4 + 0.6 · max(0, 1 − |d|).
- Ground: Fern's always under; Slate's over it at max(0, 1 − |d|).
- Header buttons: fill and edge mixed between the courses' by `pos`.
- Release: the native snap (`snapToInterval`, deceleration `fast`), which keeps the flick's speed. A tap on the side island scrolls to it.
- Reduce Motion: no drift or scale, fades only (the side island peeks the same, full size); a tap or VoiceOver step jumps.
- Arrival and leaving: the app's glide; the grounds and header hold still.

## Haptics and VoiceOver

- A `tick` as a new course comes to rest in the centre. Nothing on Play, Close or the scroll itself.
- The carousel is one adjustable element: "Fern, skill 2 of 3, 18 holes · Par 50"; swipe up or down to change course. The cross-fading copies are hidden from VoiceOver; the button reads "Play Fern".

## Differences from the board

- The board's islands are 250 wide (contain in 250 × 292, so about 224 of island) with drift 80; on the phone that left little island and, unsized, the image ran off the right edge (13 mini, 15 Dec). The app fits the island to the width instead, peek 20.
- The board settles with a critically damped spring; the app uses the native snap (same feel, keeps the flick).
- The islands' gentle bob in the canvas CSS is not applied on the board, so not built.
- Sheet tones and the cup's colours per course are derived, not designed; confirmed (owner, 18 Dec).
