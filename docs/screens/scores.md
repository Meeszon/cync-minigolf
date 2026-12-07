# Scores (plan step 4.6)

Scores lives on the round's screen (`/round`), on the same ground as the hole: the walkthrough's
`Scr_ns` is "not started → in round ↔ scores". The header title and the nav's Number ring swap the
hole and the scorecard in place; nothing navigates.

Sources: All screens › `Scores` (the `Ranking` board opened with `start-view="Scores"`); App
walkthrough › `Scr_ns` (its scorecard markup, `heat`, `hgVals`, `hgScroll`, `viewVals`,
`glideView`, `GL`, `numBtn`). Numbers below are artboard points (390 × 844) unless they say
otherwise. Where the board and the walkthrough differ, this follows the walkthrough (see
"Differences" at the end).

## Where every value comes from

Every number on the screen comes from `gameState` (`src/domain`). The screen counts nothing; the
view (`src/screens/round/scores-view.ts`) only picks and words.

| On screen | From |
|---|---|
| Column order (whoever plays first on the left, as the hole's list) | `game.turnOrder` |
| Names, initials, dot colours | `game.players`, `round.balls[].colorName` → `ballColors` (fill) |
| The ringed head, bold name (whose turn it is) | `game.activeBall` (none once the round has ended) |
| The current hole (band, filled number), holes still to come (faded number) | `game.currentHole` (none once ended) |
| A tile's strokes | `game.scores[ball].holes[hole].strokes` |
| A tile's state (empty, playing, done) | that hole's `finish` and `strokes` (`cellOf`, below) |
| The fixed-score dot | that hole's `fixed` |
| Totals: vs par so far | `game.scores[ball].vsPar` (the counted holes, the current one once that ball is done with it) |
| Totals faded | the ball's current hole has `finish === null` (still to play it, or playing it) |
| Place ("1st", "2nd"…), the leader's filled pill | `game.settledRanking` (new: ranked over only the holes every ball is done with; ties share a place) |

A tile (`cellOf`):
- **done**: the ball finished the hole with strokes (holed, capped, or left after strokes). Its heat.
- **playing**: the ball is on the hole and not done: the live ball (even at 0), or a ball the
  sensor counted strokes for out of turn. A dashed tile with the count so far.
- **empty**: not reached yet, or left with no strokes (a skipped hole; DECISIONS › Skipped hole).

## Layout

Header (the shared `ScreenHeader`): unchanged buttons (Your group, the Fix a score pen). The title
is the switch: "Hole N" and "Scores" stacked in one place, a chevron 8 from the switch's right
edge, turned over (180°) on Scores. The switch is as wide as the wider of the two titles (measured,
as the walkthrough's grid stacks them), so the chevron stays put through the swap and keeps the
designed gap (30 padding − 8 − 18 = 4) to whichever title is wider.

The card: 16 in from each side, 18 under the header row (116 on the artboard), down to 8 above the
nav (730). Left to right:

- **Hole column**, 40 wide, stays put, on top of the scroller (touches pass through it to the
  scroll): a 74 spacer for the heads, then the rows (padding 8 top, bottom and left). Each row
  holds the hole number in a `Pill` (min 24 wide, 18 tall; Lexend 12/16, 500; the current hole 700
  and filled white with the venue ink; holes still to come at 60%).
- **Players**, in a sideways scroller as wide as the whole card. The heads and the totals start
  40 in (over the hole column's width) and scroll on to the card's left edge; the tiles start at
  the hole column and are masked there, so nothing shows under the numbers.
  - Heads, 74 tall: the `BallDot` (32, the initial in the venue ink) 8 from the top, the name 8
    under it (Lexend 12/16, 500; 700 and a 2 px white ring 2 outside the dot for whoever's turn
    it is), one line, ellipsed, 2 padding each side.
  - Rows, in the box (black 16%, radius 20, 74 from the card's top, behind both parts): padding
    8 0; 18 holes: rows 23 tall, 2 apart, tiles 18 tall, radius 8, Unbounded 700 12; an 8 gap
    before hole 10. 9 holes: rows 32, 4 apart, tiles 26, radius 10, 13 pt, no gap. A tile fills its
    column. The current hole's band (white 16%) runs from 8 in on the hole column (radius 8 on the
    left) across the columns (radius 8 on the right).
  - Totals, 12 under the box, 56 tall, headed by "TOT" in the 40 at their left (Lexend 600 12/16
    caps, 1.8 tracking, 85%), which scrolls with them: vs par (Unbounded 700 16/20) 4 over the place `Pill` (18
    tall, padding 0 8; Lexend 600 12/16 caps, 1.8 tracking; the leader's filled white with ink,
    others clear at 85%). Faded to 45% while that player still has the current hole to play.
- Up to 3 players the columns share the width (6 apart, 8 end padding). From 4 each column keeps
  84 (4 apart) and the players scroll sideways (4 players: 356 of content in 318 on the artboard;
  6 on the 13 mini: 532 in 303).

The tile numbers are drawn with `CentredGlyph` (the font's own line box, the digit's ink on the
tile's centre), so they sit in the middle in every venue's font.

Heat (`heatTile`): 1 (a hole in one) solid white with the number in the venue ink; 2 white 28%,
3 15%, 4 6%; 5 and up black 22%. An empty tile is white 6% on the current hole, 3% elsewhere; a
playing tile is clear with a 1.5 px dashed white edge. The fills are the same for every venue; what
changes per venue is the ground under them and the ink of a hole in one, the filled pills and the
filled ring's number.

**The 13 mini** is 35 points shorter here (header ends at 101, nav top 706: 579 for a card that
needs 614). The rows close up by 2 (21 tall; tiles stay 18), which takes back 36, so the card ends
just above the nav as on the artboard. A row never gets nearer its tile than 2; only on a phone
much shorter than the 13 mini would the card scroll up and down as well. A 9-hole card fits with
room to spare and keeps its rows.

The bottom nav is the round's. On Scores the Number ring fills white and its number turns the
venue ink.

## States

### 1. Hole ⇄ Scores (only once the round is on)

Before the round starts neither the title nor the ring is a switch. Once it is on, a tap on either
swaps. Scores opens on the same scroll position it was left at (it stays mounted).

### 2. Two or three players

The columns share the width; nothing scrolls, no edge fades.

### 3. Four to six players: sideways

The players' part is a native horizontal scroll view: it tracks the finger 1:1, carries momentum,
rubber-bands at the ends, and comes to rest with a column's left edge where it started (or at the
very end). The hole numbers stay put. The edges fade (a mask, so it works on every ground): the
left over 20 while there is more to the left, the right over 36 while there is more to the right.
The mask is three strips: the heads and the totals (with "TOT") fade at the card's left edge; the
tiles are clear under the hole numbers and fade from the numbers' edge. Each fade comes in with the
finger over its own length of scroll, on the UI thread.

The current hole's band has a piece behind its number (the hole column) that joins the band across
the tiles. Once the tiles move away from the start, either way (scrolled on, or pulled past the
start in the bounce), that piece fades out over the first 4 points and the band's left end over the
tiles rounds (to 8, like its right end) in step; both come back as the tiles return to exactly 0.
All from the scroll offset on the UI thread; the number's filled pill stays.

### 4. The hole being played

Its band, its number filled; the live ball's tile dashed with its count (0 at first); balls that
are done show their heat; balls still to play it show an empty tile. Their totals are faded.

### 5. Holes not yet played

Empty tiles (white 3%), numbers at 60%.

### 6. A stroke, a hole finished, the turn passing, a new hole (while Scores shows)

The tiles, ring, bold name, totals and places change in place, at once (as the walkthrough). Only
the rows that changed redraw. Columns reorder once, at hole 2, if the order the balls first played
hole 1 in differs from the group order (`turnOrder`).

### 7. A fixed score

A 4 px dot in the tile's top right corner (3 in), in the tile's text colour.

### 8. A hole in one

The tile is solid white. On Scores the moment is skipped (CONTEXT › Hole in one): the Hole in one
moment does not play; it plays only for one that happens while the hole is showing.

### 9. The round ending

No current hole, no ringed head, nothing faded; Results comes 900 ms after, as from the hole.

### 10. Reduce Motion

Nothing moves, scales or spins; opacity and colour still fade (the walkthrough's rule):
- the swap is opacity only: the leaving view out in 120 ms, the coming one in over 180 ms from 60;
  the titles the same;
- the chevron turns over at once;
- the ring's fill and number colour fade in 200 ms;
- scrolling is the finger's, as always.

## Motion

Hole → Scores (the walkthrough's `glideView`, the Glide's own timings, `GL`):
- the hole (dial, label, list) fades out moving 12 up, 140 ms, `cubic-bezier(.23,1,.32,1)`;
- the card fades in from 24 below, 260 ms from 80 ms, same curve;
- the title: "Hole N" out 6 up, "Scores" in from 12 below (half as far), same times;
- the chevron turns over, 460 ms, same curve;
- the ring fills white and the number turns ink, 280 ms ease-out (a white and an ink column of
  numbers cross-fade, rolling as one, so the number never jumps).

Scores → hole mirrors it: the card out 12 down, the hole in from 24 above, the titles likewise.
A tap mid-swap turns it round from where it is. The ground and the header buttons never move or
fade. Both views stay mounted the whole time (the hidden one at opacity 0, out of VoiceOver and
touch), so a swap never waits for anything to be built and there is no empty frame either way.

## Reaching each state (dev panel)

- Two to six players: Dev panel › Round › pick 2, 3, 4, 5 or 6, then Join a new simulated round,
  and go through Pick your ball, Your name, Your group, Join the round.
- The round on: Sensors › Ball on tee 1 (or Autoplay 1×). Then tap "Hole 1" or the ring.
- Finished holes and heat: Autoplay 5× or 20× for a while (Pause to hold), or Sensors · turn ›
  Stroke / Holed / Strokes to the cap, and Hole in one · coupon › Hole in one.
- A fixed score: Sensors · turn › Fix last hole +1 (the live ball's last hole with strokes, one more).
- The round ending on Scores: Autoplay 20× with Scores open, or End: desk.
- Each venue: Dev panel › Venue.
- Reduce Motion: iOS Settings › Accessibility › Motion › Reduce Motion.

## Differences between the boards (built as the walkthrough)

- **The swap**: the `Ranking` board's `viewVals` uses a "roll" (opacity 320 ms, 64 px over
  460 ms); the walkthrough's `glideView` uses the Glide (12 / 24 px, 140 / 260 ms from 80). Built
  as the walkthrough, which matches every other swap in the app.
- **Edge fades**: the walkthrough switches each fade on or off at 2 px from an end; here each fade
  follows the finger over its own length (20 / 36), so nothing pops at the start of a scroll.
- **Snap**: the walkthrough's CSS `scroll-snap-type: x proximity` snaps only near a column; iOS
  snaps every fling to the nearest column (or the end).

## Shared components

| Component | API | Used later by |
|---|---|---|
| `ScoreGrid` (`components/scores/score-grid.tsx`) | `columns` (`ScoreColumn`: name, initial, colour, active, vs par, place, first, pending), `rows` (`ScoreRow`: hole, current, later, `cells`, a `signature` so a row redraws only when it changes), `metrics` (`scoreGridMetrics`), `renderCell` (the Fix hook: a tile's content in place of the reading tile, e.g. a stepper) | Fix a score (4.7), Results (M3 share cards) |
| `scoreGridMetrics`, `edgeFades` (`score-grid-layout.ts`) | The sizes for a width, a height, holes and players; the edge fades at a scroll offset | |
| `heatTile` (`heat.ts`) | A finished hole's fill and text colour | Share cards |
| `Pill` (`components/pill.tsx`) | `label`, `filled`, `variant`, `height`, `padX`, `minWidth`, `color` | "You" tag, vs par on Results |
| `ScreenHeader` | new: `altTitle` + `showAlt` (two titles in one place, swapping with the vertical Glide; the chevron turns over) | Fix (the stepper) |
| `BottomNav` round centre | new: `filled` (the ring white, the number ink), `onPress` | Hole in one, Return balls |
| `NumberRing` | new: `filled`; the number centred in every venue's font (DECISIONS › Number ring centred) | |
| `BallDot` | new: `outline` (a 2 px white ring 2 outside) | Results |
