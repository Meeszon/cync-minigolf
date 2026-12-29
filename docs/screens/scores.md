# Scores (plan step 4.6; its own page since the 10 Dec design, built 14 Dec)

Scores lives on the round's screen (`/round`), on the same ground as the hole, as a page beside it:
the nav's right tab (Scores) glides it in from the right while the hole glides away to the left;
the nav's centre glides the hole back. Nothing navigates.

Sources: the 10 Dec `Ranking` board ("hole-picker prototype r6") and its comment, as transcribed
in the design brief (`BRIEF-10dec-round-and-stats.md` › A); All screens › `Scores` (the `Ranking`
board opened with `start-view="Scores"`); App walkthrough › `Scr_ns` (its scorecard markup, `heat`,
`hgVals`, `hgScroll`, `viewVals`, `glideView`, `GL`, `numBtn`). Numbers below are artboard points (390 × 844) unless they say
otherwise. Where the board and the walkthrough differ, this follows the walkthrough (see
"Differences" at the end).

## Where every value comes from

Every number on the screen comes from `gameState` (`src/domain`). The screen counts nothing; the
view (`src/components/scores/scores-view.ts`, words from the catalogue's `scores` section, `src/copy/en.ts`) only picks and words.

| On screen | From |
|---|---|
| Column order (whoever plays first on the left, as the hole's list) | `game.turnOrder` |
| Names, initials, dot colours | `game.players`, `round.balls[].colorName` → `ballColors` (fill) |
| The ringed head, bold name (whose turn it is) | `game.activeBall` (none once the round has ended) |
| The current hole (band, filled number), holes still to come (faded number) | `game.currentHole` (none once ended) |
| A tile's strokes | `game.scores[ball].holes[hole].strokes` |
| A tile's vs par (vs par on) | those strokes − `round.course.holes[hole].par` |
| A tile's state (empty, skipped, playing, done) | that hole's `finish` and `strokes` (`cellOf`, below) |
| The fixed-score dot | that hole's `fixed` |
| Totals: vs par so far | the ball's `game.settledRanking` entry (the holes every ball is done with, as its place); once the round has ended, `game.ranking` |
| Totals faded | the ball's current hole has `finish === null` (still to play it, or playing it) |
| Place ("1st", "2nd"…), the leader's filled pill | `game.settledRanking` (new: ranked over only the holes every ball is done with; ties share a place); once the round has ended, `game.ranking` |

A tile (`cellOf`):
- **done**: the ball finished the hole with strokes (holed, or left after strokes). Its heat.
- **playing**: the ball is on the hole and not done: the live ball (even at 0), or a ball the
  sensor counted strokes for out of turn. A dashed tile with the count so far.
- **skipped**: left with no strokes (the hole is behind that ball; DECISIONS › Skipped hole). An
  empty tile's fill with "–" in it, so players see something is missing and can fix it, as Share's
  Every hole grid. VoiceOver: "<name> skipped".
- **empty**: not reached yet.

## Layout

Header (the shared `ScreenHeader`): Your group on the left, as on the hole. The title is
"Scores", or "vs par" while vs par is on; no chevron, and it is not a button. On the right the
**vs par** toggle takes the pen's place (the header's own swap, `HeaderSwap`): 44 round, the
Lucide `diff` icon at 18 (stroke 2.22). Off it looks like the other header buttons (their fill and
edge, white icon); on it is white with a white edge and the icon in the venue ink, and says it is
on to VoiceOver (a toggle button, checked). Its colours cross-fade over 200 ms, CSS ease-out.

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
- Up to 4 players the columns share the width (6 apart, 8 end padding): 4 fit on every phone
  without scrolling sideways (owner, 21 Dec; 69 each on the 13 mini). From 5 each column keeps
  84 (4 apart) and the players scroll sideways (5 players: 444 of content in 318 on the artboard;
  6 on the 13 mini: 532 in 303).

The tile numbers are drawn with `CentredGlyph` (the font's own line box, the digit's ink on the
tile's centre), so they sit in the middle in every venue's font.

Heat (`heatOf` in `scores-view.ts`, coloured by `heatTile`): 1 (a hole in one) solid white with
the number in the venue ink; 2 white 28%, 3 15%, 4 6%; 5 and up black 22%.

**vs par on**: every finished tile shows its strokes − par ("−1", "E", "+2", the typographic minus)
and is heated by it on the same five fills: −2 or better white with ink, −1 white 28%, E 15%,
+1 6%, +2 and worse black 22%. A dashed live tile keeps its count. The totals already show vs par.
The tiles' fills cross-fade (200 ms, CSS ease-out); the grid itself does not fade. An empty tile is white 6% on the current hole, 3% elsewhere; a
playing tile is clear with a 1.5 px dashed white edge. The fills are the same for every venue; what
changes per venue is the ground under them and the ink of a hole in one, the filled pills and the
filled ring's number.

**The 13 mini** is 35 points shorter here (header ends at 101, nav top 706: 579 for a card that
needs 614). The rows close up by 2 (21 tall; tiles stay 18), which takes back 36, so the card ends
just above the nav as on the artboard. A row never gets nearer its tile than 2; only on a phone
much shorter than the 13 mini (375 × 667 with 18 holes) does the card end above the nav and scroll up and
down as well. A 9-hole card fits with
room to spare and keeps its rows.

**Bigger phones** keep the tiles' sizes; the rows take the height beyond the 13 mini's
(`roomY`), at most 4 more each (18 holes up to 27, 9 holes up to 36), as long as the card still
fits; the tiles stand further apart. The 13 mini is unchanged. The full scorecard (Results)
follows the same rule.

The bottom nav is the Ring nav: Order, the ring, **Scores** (Lucide `list-ordered`, 24,
stroke 2). On Scores the Scores tab is lit (full white, a 4 dot under it, selected) and the ring
dims to 40% (the progress ring with it, keeping its ratio) and its number to 60%; on the hole it is the other way round. Both fade over 180 ms,
CSS ease-out (DECISIONS › The Ring nav).

## States

### 1. Hole ⇄ Scores (only once the round is on)

Before the round starts the right tab is Stats, which opens Stats over the round (owner,
15 Dec, docs/screens/stats.md); as the round starts it cross-fades to Scores. Once on, the Scores tab
opens Scores and the centre goes back to the hole. With the hole picker open, the Scores tab closes
it first (sending what was changed, docs/screens/fix-score.md). Scores opens on the same scroll
position it was left at (it stays mounted). Order's own nav (over the round) has the same Scores
tab: it opens Scores under Order as Order closes. Order's centre, like every centre, leads to the hole,
never to Scores, even when Order was opened from Scores.

### 1a. vs par

The toggle in the header. On: the title glides from "Scores" to "vs par" (the title's own swap,
in from below), the tiles re-colour and re-label. Off: back again (the title in from above). It
stays as it was left while the round screen lives.

### 1b. A row opens the hole picker

A tap on the row of a hole that has been played or is being played (hole ≤ the current hole) goes
back to the hole view with the hole picker open on that hole: Scores glides out to the right, the
hole glides in with the picker already open (no second motion). The row's press shows a white 8%
fill (the shared press fill). Rows of holes not reached take no tap; after the round no row does.
VoiceOver: the row is a button with the hint "Opens this hole to fix a score".

### 2. Two or three players

The columns share the width; nothing scrolls, no edge fades.

### 3. Four to six players: sideways

The grid's own scroll goes first: with it at its start, a swipe to the right goes to the hole; once
scrolled on, it scrolls back. On the web the page does not turn by swipe while the grid scrolls
sideways (DECISIONS › Swiping between pages and back).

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

A 4 px dot in the tile's top right corner (4 in), in the tile's text colour.

### 8. A hole in one

The tile is solid white (with vs par on, its tile is heated by its vs par: on a par 2 it is −1).
On Scores the moment is missed (GLOSSARY › Hole in one): it does not play here, but plays once the
hole is back if it is still the round's latest hole in one and its hole is still being played
(the next hole not begun). Only the latest plays, once.

### 9. The round ending

No current hole, no ringed head, nothing faded; Results comes 900 ms after, as from the hole.

### 10. Reduce Motion

Nothing moves, scales or spins; opacity and colour still fade (the walkthrough's rule):
- the swap is opacity only: the leaving view out in 120 ms, the coming one in over 180 ms from 60;
  the titles the same;
- the tabs' and the ring's opacity, the vs par toggle's colours and the tiles' fills fade as
  always (180 / 200 ms);
- scrolling is the finger's, as always.

## Motion

Hole → Scores, the app's sideways glide (`SideGlideView`, as Order's menu and Your order; the
Glide's own timings, `GL`):
- the hole (dial, label, list) fades out moving 12 to the left, 140 ms, `cubic-bezier(.23,1,.32,1)`;
- the card fades in from 24 to the right, 260 ms from 80 ms, same curve;
- the title: "Hole N" out 6 to the left, "Scores" in from 12 to the right (half as far), same times;
- the pen cross-fades to vs par (the header swap: out 200 ms, in 280 ms after 60);
- the Scores tab lights up and the ring dims, 180 ms CSS ease-out.

Scores → hole mirrors it: the card out 12 to the right, the hole in from 24 on the left, the titles
likewise. The ground never moves or dims. Both views stay mounted the whole time (the hidden one at
opacity 0, out of VoiceOver and touch), so a swap never waits for anything to be built and there is
no empty frame either way.

## Reaching each state (dev panel)

- Two to six players: Dev panel › Round › pick 2, 3, 4, 5 or 6, then Join a new simulated round,
  and go through Pick your ball, Your name, Your group, Join the round.
- The round on: Sensors › Ball on tee 1 (or Autoplay 1×). Then tap the Scores tab (right in the
  nav); vs par is the header's right button; a played row opens the hole picker.
- Finished holes and heat: Autoplay 5× or 20× for a while (Pause to hold), or Sensors · turn ›
  Stroke / Holed / Strokes to the cap, and Hole in one · coupon › Hole in one.
- A fixed score: Sensors · turn › Fix last hole +1 (the live ball's last hole with strokes, one more).
- The round ending on Scores: Autoplay 20× with Scores open, or End: desk.
- Each venue: Dev panel › Venue.
- Reduce Motion: iOS Settings › Accessibility › Motion › Reduce Motion.

## Differences between the boards (built as the walkthrough)

- **The swap**: the `Ranking` board's `viewVals` uses a vertical "roll" (opacity 320 ms, 64 px
  over 460 ms); the 10 Dec comment says Scores "glides in from the right". Built as the app's
  sideways glide (12 / 24 px, 140 / 260 ms from 80), as Order's two layers.
- **The pen ⇄ vs par fades**: the board fades the pen out in 100 ms (scale .8) and vs par in over
  180 ms after 80. Built with the header's own swap (out 200, in 280 after 60), as every other
  header button swap in the app (DECISIONS › Scores page and hole picker).
- **Edge fades**: the walkthrough switches each fade on or off at 2 px from an end; here each fade
  follows the finger over its own length (20 / 36), so nothing pops at the start of a scroll.
- **Snap**: the walkthrough's CSS `scroll-snap-type: x proximity` snaps only near a column; iOS
  snaps every fling to the nearest column (or the end).

## Shared components

| Component | API | Used later by |
|---|---|---|
| `ScoreGrid` (`components/scores/score-grid.tsx`) | `columns` (`ScoreColumn`: name, initial, colour, active, vs par, place, first, pending), `rows` (`ScoreRow`: hole, current, later, fixable, `cells` with `label` and `heat`, a `signature` so a row redraws only when it changes), `metrics` (`scoreGridMetrics`), `onRowPress` + `rowHint` (fixable rows only) | Results' scorecard cover |
| `scoreGridMetrics`, `edgeFades` (`score-grid-layout.ts`) | The sizes for a width, a height, holes and players; the edge fades at a scroll offset | |
| `heatTile` (`heat.ts`) | A heat's fill and text colour (the heat itself is `heatOf` in `scores-view.ts`) | Share cards |
| `scoresView` (`scores-view.ts`) | The grid's columns and rows from `game`, `round` and `copy` (`ScoresCopy`), with `vsPar` | Results' scorecard cover |
| `Pill` (`components/pill.tsx`) | `label`, `filled`, `variant`, `height`, `padX`, `minWidth`, `color` | "You" tag, vs par on Results |
| `ScreenHeader` | `sideTitle` + `onSide` (a page beside: the titles glide sideways), `open` (the chevron turned over) | Hole picker (the title opens it) |
| `HeaderToggle` (`components/screen/header-toggle.tsx`) | `icon`, `iconSize`, `label`, `on`, `onPress`: a header round button that stays on, colours cross-fading | |
| `BottomNav` | `active: 'scores'` + `onScores`: the Scores tab in a started round | Order (its nav over the round) |
| `CentreTab` (`nav/nav-centre.tsx`), `HoleNumber` (`nav/nav-number.tsx`) | the nav's centre; the number centred in every venue's font (DECISIONS › The Ring nav) | |
| `BallDot` | new: `outline` (a 2 px white ring 2 outside) | Results |
