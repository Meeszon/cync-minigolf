# Fix a score (plan step 4.7)

Fix a score lives on the round's screen (`/round`), on the hole view: the walkthrough's `Scr_ns`
opens an edit view in place ("Quick fix with the square pen", 24 Nov). The pen (top right) turns
the hole into the editor: the dial gives way to a short intro, each row of the list gets − the
count +, the title gets ‹ › to reach an earlier hole, × puts everything back and ✓ keeps it. No
pop-up, no new screen.

Sources: All screens › `Fix a score` (`WIP-EditPutts`: the `Ranking` board opened with
`start-edit`); App walkthrough › `Scr_ns` (its markup with `ns.ed.*` and `r.sShow`, and `edVals`,
`edRow`, `edBump`, `edOpen`, `edCancel`, `edDone`, `edStep`, `edReset`). Numbers are artboard
points (390 × 844) unless they say otherwise. Where the board and the walkthrough differ, this
follows the walkthrough (see "Differences").

## Where every value comes from

Every score comes from `gameState` (`src/domain`). The screen counts nothing: what a player sets
with − and + is a **draft** (per ball and hole) that lives only on this phone until ✓. Then each
changed score goes out through the round service (`fixScore`) and comes back as a `scoreFixed`
event, so the list, Scores and the dial show it from the game like any other score. The view is
`src/screens/round/fix-view.ts` (pure, tested); the state `use-fix-score.ts`.

| On screen | From |
|---|---|
| The holes ‹ › reach | the first course hole to `game.currentHole` (once ended: the last hole played) (`fixRange`) |
| The hole it opens on | the hole being played |
| Rows, their order, names, dots | `game.turnOrder`, `game.players`, `round.balls[].colorName` |
| A stepper's count | the draft if there is one, else `scores[ball].holes[hole].strokes` |
| A dash | no strokes, where that is not a count (a skipped hole, a ball still to play the hole) |
| − / + limits | `fixLimits` (below), the cap from the venue's rules (`strokeCap`) |
| The dot under a count | that hole's `fixed`, or a draft that differs from the game |
| "Undo changes on hole N" | the draft has a change on this hole |
| The hint | "Use ‹ › to fix an earlier hole." when there is an earlier hole, else nothing |

**Limits** (`fixLimits`; the walkthrough's `edCanS` / `edMinS`, with the cap):

- a hole the ball is done with (holed, capped, left): 1 to the cap. A skipped hole (left with no
  strokes) shows a dash; + makes it 1.
- the hole the ball is playing (its turn, or strokes counted out of turn): 0 to the cap, so a
  stroke counted by mistake can go. The domain takes a fix to 0 only here (DECISIONS › Fix a
  score).
- a hole it has not played yet: a dash, − and + both faded.
- the cap: 9 (OPEN: Cap reached). A fix to the cap on the hole being played finishes it, as in
  the game.

## Layout

**Header** (the shared `ScreenHeader`):
- left: × (`RoundIconButton`, tinted, `close` icon) in Your group's place;
- title: "Hole N" where it was, with ‹ and › either side (36 × 44 each, an 18 px chevron at 2.4,
  2 from the title, which keeps at least 84 wide). An arrow that cannot go further is at 30%.
  The switch's chevron is gone; the title takes no tap;
- right: ✓ (`RoundIconButton` `variant="white"`: white fill and edge, the `check` icon in the
  venue ink) in the pen's place.

**The intro**, where the dial was: centred in the band from the hole block's top (16 under the
header) to 24 above the list's heading, 32 in from each side (`roundGeometry().introTop /
introBottom`):
- "Fix a score": display 700 24/28, −0.5 tracking, centred;
- 12 under it: "The ball counts every stroke. If it got one wrong, change it with − and +." (Lexend
  16/22, 85%, centred, at most 300 wide);
- 8 under that, a 44 tall line: "Undo changes on hole N" (Lexend 500 14/20, underlined, 8 padding
  each side, a button) once something on the hole is changed; else the hint (Lexend 14/20, 60%).

**The list** keeps its place and size (`RankList`). Per row: the dot and the name as before (no
bold, no dimmed row while fixing); in place of the vs par and the count, the stepper
(`ScoreStepper`): − (a 44 button with a 36 circle, white 12%, a 16 icon at 2.4), the count 30 wide
(Unbounded 700 16, centred on the circles from the font's metrics, `centredNumberStyle`; a dash is
a drawn 9 × 2.5 bar, so it is on centre in every font), + likewise. The stepper reaches 8 into the
row's right padding, so the + circle ends 8 from the row's edge. The changed dot: 5 px white, its
centre 14.5 under the count's middle. The highlight is gone.

**The 13 mini** (35 shorter): the list keeps its place at the bottom, so the intro's band is 35
shorter; it centres in what is left (4 players: 117–406; 6 players, the tightest: 117–342, for an
intro about 136 tall). Nothing else changes.

**Reading list**: a score a phone fixed on the hole being played shows a 5 px dot at 85%, 6 to
the left of its vs par (where the vs par would end when it has none), on the row's middle. The
walkthrough puts it at the count column's left, between the vs par and the count; moved after
the first phone check (2026-12-06), because there it read as part of neither. Scores' tiles already
show their dot (4.6).

The nav stays; its ring is not a switch while fixing.

## States

### 1. Opening from the pen (the hole showing)

The pen shows once the round is live (as before). A tap opens on the hole being played with
nothing changed. Motion below.

### 2. Opening from Scores

The pen is in the header on Scores too. A tap swaps back to the hole (the Scores ⇄ hole Glide:
card out 12 down, hole in from 24 above, "Scores" → "Hole N") and the hole comes in already
showing the editor: its parts swap without motion while it is out of sight (`instant`), so
nothing fades inside a view that is gliding. The header's buttons, chevron and arrows cross-fade
as from the hole.

### 3. Picking a hole

‹ and › step one hole, between the first hole and the hole being played. "Hole N" and every
stepper change in place, at once (as the walkthrough; quick taps through several holes stay
quick). The draft is kept per hole, so changes on hole 3 survive a look at hole 5.

### 4. Picking a ball, stepping

Each row is its own stepper: − and + step one stroke, with a light selection haptic; at a limit
the button is at 30% and does nothing. The count changes at once; the dot shows while the count
differs from the game's (or the score was fixed before). VoiceOver reads each stepper as one
adjustable control ("Sam, hole 3: 2 strokes, changed"; swipe up or down).

### 5. Undo changes on hole N

Drops what was changed here on this hole only; the counts go back to the game's.

### 6. Saving (✓)

The editor closes (motion below) and every drafted score that differs from the game's as it is
now goes out, each as its own fix (`fixesToSend`: held to the limits as they are now, so a 0 on a
hole that was finished meanwhile goes out as 1). They come back as events. A fix the service turns
down shows a toast ("A fixed score did not save. Try again."). With nothing changed, ✓ just
closes. A fix never makes or takes a hole in one moment (DECISIONS › Hole in one), and the
live ball's new count shows on the dial with its usual tumble.

### 7. Cancelling (×)

Closes; nothing is sent. The steppers fade out holding the numbers they had (no flicker back to
the old ones mid-fade); the counts coming in are the game's.

### 8. A fix arriving while open (another phone)

A stepper nobody touched here follows the game: its count changes in place and its dot shows. A
stepper changed here keeps this phone's number (it is the one being fixed); ✓ sends it over the
other.

### 9. The round moving on while open

The game keeps going underneath (the dial keeps up while hidden, so it is right the moment it
fades back). The hole being fixed stays put; when the round reaches the next hole, › can go one
further. A new stroke on the hole shows on its stepper (state 8). A ball that finishes the hole
meanwhile goes from 0–cap to 1–cap. A hole in one while open skips its moment, as on Scores (the
walkthrough holds it while editing; docs/screens/hole-in-one.md).

### 10. The round ending while open

Results waits: the move to Results (900 ms after the end) starts only once the editor closes, so a
fix to the last hole, the likeliest one, is not lost. Fixes after the end still count (the domain
takes them).

### 11. Reduce Motion

Opacity only: everything that swaps fades over 200 ms (no 8 px rise for the intro, no wait).

## Motion

One rule for every part that swaps (the walkthrough's `dialTr` / `introTr`, rebuilt as
`useFadeSwap`): what goes fades out in 200 ms (CSS ease-out); what comes fades in over 280 ms on
`cubic-bezier(.23,1,.32,1)`. Nothing moves except the intro.

Opening:
- 0 ms: the dial, its balls and the name under the live ball fade out (200); so do the vs par and
  counts in the list, the highlight, Your group, the pen and the title's chevron;
- 60 ms: the intro fades in and rises from 8 below (280); the steppers, ×, ✓ and ‹ › fade in
  (280). Both overlap, so no frame is empty;
- at once: the rows' dimming lifts (320 ms, as a row coming back) and the bold name turns 500.

Closing mirrors it, without the wait: the intro fades and drops 8 (200), the steppers, ×, ✓, ‹ ›
fade (200); the dial, counts, highlight, Your group, the pen and the chevron fade in (280). The
ground, the header row, the list's box and the nav never move or fade.

## Reaching each state (dev panel)

- A live round: Dev panel › Round › 2–6 › Join a new simulated round, through Pick your ball, Your
  name, Your group, Join the round; then Sensors › Ball on tee 1, Stroke a few times.
- Earlier holes to fix: Autoplay 5× for a while, then Pause.
- A skipped hole (a dash that can be filled in): the dev panel has no way to make one yet (its
  sensors act on the live ball only); covered by `fix-view.test.ts`.
- From Scores: tap "Hole N" or the ring, then the pen.
- The live ball down to 0: open on the hole being played, − on the live ball's row.
- The cap: + until 9 (+ fades).
- A fix arriving while open: open, step to the live ball's previous hole, Dev › Sensors › Fix
  last hole +1, back: that stepper shows the new count and its dot.
- The round moving on while open: Autoplay 5× with the editor open.
- The round ending while open: Autoplay 20× near the last hole, open the editor before the last
  ball holes; Results comes only after × or ✓.
- Each venue: Dev panel › Venue. Reduce Motion: iOS Settings › Accessibility › Motion.

## Differences between the boards (built as the walkthrough)

The `Fix a score` board is the `Ranking` board opened in its edit view, the same code as the
walkthrough's `Scr_ns`, so the boards agree on layout and states. Where this differs from the
walkthrough, and why:

- **Header and list swaps cross-fade.** The walkthrough swaps the header buttons, the title's
  arrows and the rows' counts in one frame (`display`) and drops the highlight at once, while the
  dial and intro fade. Here all of them use the dial's and intro's own timings, so the change reads
  as one motion and nothing pops.
- **Undo** drops only this session's changes on the hole. The walkthrough also takes earlier
  fixes back to the sensor's count (it keeps the original); the game state does not keep the
  sensor's count once fixed, and a phone never undoes another phone's fix.
- **A dash for a skipped hole** that can be filled in: the walkthrough has no skipped holes.
- **Scores' `renderCell`** (a stepper in a tile) stays unused: the walkthrough fixes on the hole,
  and from Scores the pen goes back to the hole.

## Shared components

| Component | API | Used later by |
|---|---|---|
| `ScoreStepper` (`components/scores/score-stepper.tsx`) | `strokes` (null: dash), `value`, `min`, `max`, `editable`, `changed`, `onStep(±1)`, `accessibilityLabel`, `name` | Scores' `renderCell` if a fix in the grid is ever designed |
| `useFadeSwap` / `FadeSwapView` (`components/motion/use-fade-swap.tsx`) | `shown`; `late` (in after 60), `lift` (8), `instant` | any in-place swap without movement |
| `ScreenHeader` | new: `stepper` (`HeaderStepper`: ‹ › beside the title, the chevron fading out) | |
| `RoundIconButton` | new: `variant="white"` (Done) | Results, Return balls |
| `RankList` | new: `editing` + `editInstant`, a row's `editor` (cross-fades with the note and count), `marked` (the fixed dot) | Results' leaderboard (marked) |
| `Icon` | new: `close`, `check`, `chevronLeft`, `chevronRight`, `minus`, `plus` | |
| Text variants | new: `heading` (display 700 24/28), `link` (Lexend 500 14/20) | Results, Hole in one |
