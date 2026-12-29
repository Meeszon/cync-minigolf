# Round not started and In round (plan steps 4.4 and 4.5)

One screen, one route (`/round`), on one ground: the walkthrough builds Round not started and In
round as one screen (`Scr_ns`, "not started → in round ↔ scores"), so the first ball can roll onto
the tee and the round go on without a screen change. Scores (4.6) and Fix a score (4.7) live on
this screen later too.

Sources: All screens › `NotStarted`, `NotStarted-Instruction`, `Ranking` (In round); App
walkthrough › `Scr_ns` (its markup, `wVals`, `ivVals`, `rkVals`, `dialSpot`, `drawBalls`,
`hitPlan`, `teeGo`, `advance`). Numbers below are artboard points (390 × 844) unless they say
otherwise.

Where the All screens boards and the walkthrough differ, this screen follows the walkthrough,
because the motion needs it (see "Differences" at the end).

## Where every value comes from

Every number on the screen comes from `gameState` (`src/domain`). The screen counts nothing.

| On screen | From |
|---|---|
| Not started / In round / ended | `game.status` |
| "Hole N", the nav number | `game.currentHole` (1 before the round starts) |
| Who's up (the name under the spot, the highlight) | `game.activeBall` |
| Whether that ball is in the live spot (only the name) or awaited (an empty spot, the tee, "Place your ball") | `game.activeOnTee` |
| The ball after it on the dial (next up) | `game.upNext[0]` |
| Row order | `game.turnOrder` (new: hole 1 in group order, later holes in the order the balls first played hole 1, see DECISIONS › Turn order) |
| A row's strokes, the live ball's count | `game.scores[ball].holes[currentHole].strokes` |
| A row is done with the hole (dimmed, vs par shown) | that hole's `finish !== null` |
| A row's vs par | that hole's `strokes − par` (the walkthrough's `vpRow`; owner, 18 Dec) |
| Names and initials | `game.players` |
| Holes in one | `game.holesInOne` (a new entry plays the moment, see below) |
| Ball colours | `round.balls[].colorName` → `ballColors` |

## Layout

Header (the shared `ScreenHeader`): the Your group button (left), "Hole N" with a chevron
(centre), the Fix a score pen (right). "Hole N" and the pen open the hole picker; while it is open
the title follows the centred hole, the chevron turns over (180°, 280 ms out-curve) and a white ✓
takes the pen's place, an × (close without saving) Your group's (docs/screens/fix-score.md). Until the round is live, the ? holds the
pen's place, and the two cross-fade when it goes live (the shared header swap: out 200 ms, in
280 ms after 60), so the corner is never empty, from Your group's ? straight through. The chevron
(at 80%) shows, and the title takes a tap, from the same moment.

The ? opens the instruction video sheet (state 2), the round's only help; there is no round
HelpSheet (owner, 14 Dec). It does nothing during the landing, until the pen takes its place.

Below the header, 16 under it, the hole block runs down to 8 above the nav. In it, from the
bottom up:

- **Players list** (`RankList`), at the block's bottom with a bottom margin of
  `round((6 − n) × 48 / 3)` (Balanced: the room fewer players leave is shared out in three).
  "Players" (Lexend 500 14/20, 85%) and "Strokes" (same, centred over the strokes column) on a
  row 4 in from each side, 12 above the box. The box: black 16%, radius 20, padding 8. Rows: 44
  tall, 4 apart, radius 12, padding 0 12, gap 16 (8 and 10 on phones under 375 wide, for the name): the ball dot (28, the ball's fill colour, the
  initial in the venue ink, display 700 12), the name (Lexend 16/22, 700 for the live ball, 500
  for the others, one line), the vs par (36 wide, Lexend 500 16/20 85%, right-aligned, pulled 12
  into the strokes column's padding), the strokes (44 wide, centred, display 700 16/20). A row
  done with the hole is at 60%. Nothing marks a score at the cap.
- **The dial**: a dashed circle (radius 380, 1.5 px, white 20%) whose centre is far below the
  screen; the live ball sits on it at twelve o'clock. Its origin is `−50 + round((6 − n) × 48 /
  3)` from the block's top; the circle's centre is 530 below the origin, the live spot 150 below
  it. Balls are 144 across, 0.97 of that for 5 players and 0.93 for 6. Under each ball a soft
  shadow: the same circle, 8 right and 12 down, blur 7, black 32%.
- **Label** under the live ball: the name (display 700 32/36, −0.5 tracking) 12 below
  `240 − (1 − scale) × 72` from the origin. While their ball is awaited, "Place your ball" 8
  under it in the subtext style (`body`, Lexend 16/22, secondary); in play, only the name. The
  line's 22 stays reserved either way, so the name never moves (owner, 15 Dec: no caps cue).

The 13 mini is 35 points shorter here than the artboard. The list keeps its place at the bottom;
the dial moves up by two thirds of what is missing, so the gaps above the ball and between the
label and the list shrink about evenly (a layout choice for the smaller phone; on the artboard's
size everything is where the walkthrough puts it).

**Air under the title (owner, 28 Dec: at 6 players the ball sat too close to "Hole N").** For every
number of players the ball keeps about 32 under the header, and the line under the name at least 12
over "Players". Where that does not fit, room comes from, in turn: the list's bottom margin, the
ball (down to 0.88 of its size), then the rows (down to 40); the 30 between the ball and its name
stays (`roundLayout.snug`). On the 13 mini only 6 players need it: the ball is 127 (was 134) and the
rows 42.

| 13 mini, players | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| Header to ball | 79 | 63 | 47 | 33 | 32 (was 13) |
| Name to "Players" | 96 | 80 | 64 | 50 | 45 |
| "Place your ball" to "Players" | 66 | 50 | 34 | 20 | 15 |
| List to nav | 72 | 56 | 40 | 24 | 8 |

**SE (375 × 667)**: 2 to 4 players fit the rule above (with 4 the ball is 127 and the rows 41).
With 5 and 6 there is no room for it: the ball keeps at least 8 under the header and the line under
the name at least 8 over "Players"; nothing overlaps. The phone gives up, in turn: the list's bottom
margin, up to 12 between the ball and its name, the ball (down to 0.75 of its size), then the rows
(down to 36; the dot stays 28). With 5 the ball is 0.75 and the rows 43, with 6 the rows are 36. Fix a
score's rows stay at least 44. `roundLayout.short`.

Bottom nav: the Ring nav, the same on every screen (DECISIONS › The Ring nav): 72 tall, three
equal columns, 8 above the safe area's bottom (at least 16 from the edge). Order and Scores (Lucide
`list-ordered`; Stats until the round starts, opening Stats) are bare 24 line icons at 60%,
full white with a 4 dot under the lit one, and the centre is a 58 white ring with no fill, with
the progress ring round it: a 70 ring on a white 14% track, the holes played in white 75% from
12 o'clock, clockwise. The hole number inside in display 500 22, −0.5 tracking, each number nudged to its optical centre.

## States

### 1. Not started (`status: 'notStarted'`)

- Header: "Hole 1", no chevron, the title is not a button. Pen hidden.
- The tee circle on the live spot: radius 70 (× the ball scale), 2.5 px white at 50%, dashes
  4.62 / 6.38 with round caps.
- The dial circle has a gap round the tee: nothing within 82 of the circle's top point.
- It looks like a tee wait between turns (6a) (owner, 14 Dec): the label under the spot, in the
  same place as a turn's, reads "Who's first?" (the name's style) over "Place your ball in the
  white circle." in the subtext style (Lexend 16/22, secondary), like the rest of the app's
  subtexts (owner: not the cue's caps). VoiceOver reads
  "Who's first? Place your ball in the white circle."
- The spot stays empty and no ball shows: all balls wait out of sight under the screen (at 180°),
  showing the venue logo. Unlike a turn, no ball waits at next up, as nobody is up yet.
- No list (it is laid out but hidden: opacity 0, 24 lower).
- Nav centre: number 1, the progress ring only its track (no hole played). Not a button. The
  right tab is Stats: it opens Stats over the round (owner, 15 Dec; docs/screens/stats.md),
  whose centre leads back here. It cross-fades to Scores as the round starts (the shared fade swap).

### 2. The instruction video sheet (Not started only)

- Comes up 420 ms after the screen comes in (every time it does, while the round has not
  started; not again on coming back from Your group or the dev panel once it has been put away,
  as the header's ? is there for that): the card rises from below its own height + 60, 500 ms `cubic-bezier(.32,.72,0,1)`;
  the scrim (black 50%) fades in over 400 ms ease-out.
- The card: 10 from the left, right and bottom, radius 36, padding 28 20 20, the venue's sheet
  gradient, an inset 1 px white 16% top edge and a 0 18 50 black 35% shadow.
- "PLACE YOUR BALL" (display 700 14/18 caps, 0.9 tracking, centred); the video, 220 tall,
  radius 24, black 16% behind it, 24 below (1.3× speed, full length, looping, muted); "Place your
  golf ball in the white circle to start the round. Then just play." (Lexend 16/22, 85%,
  centred) 20 below; Got it (`PrimaryButton`) 24 below.
- Got it or a tap on the scrim puts it away: 340 ms, same curve; scrim out 340 ms ease-out.
  The header's ? brings it back (the video from the start).
- OPEN: Instruction video. There is no video file in the repo (the canvas has it as a blob). A
  labelled stand-in shows in its place.

### 3. The round starting (`notStarted` → `playing`)

Any sensor event starts the round (DECISIONS). On this screen, in the walkthrough's order
(`tee`, `teeGo`, `wVals`), from the moment it starts:

- With the sheet up, it goes down first (340 ms) and nothing else changes for 280 ms (the
  walkthrough's `tee` waits, then calls `teeGo`): "Who's first?" and the
  chevron stay as they are until then. The times below count from `teeGo`.
- 0 ms: the first live ball is placed, without motion, at the next-up spot (54°); the next-up ball
  just under the right edge (180°); the others where they go. Stats cross-fades to the Scores tab
  (the centre does not change; it becomes a button).
- 40 ms: the live ball rolls onto the tee: 760 ms along the dial on `cubic-bezier(.45,0,.2,1)`,
  turning as far as it travels (an ease-in-out cubic over the same 760 ms).
- 40 ms: the tee ring's flash starts with the roll, as on any turn's landing: over 1226 ms ease-out it holds (50%, 2.5 px) until 55%,
  is fully white and 4 px at 70%, and has faded out by 100%.
- 580 ms: "Who's first?" goes as a turn's name does (160 ms ease-out, up 4 px), 240 ms before
  the name, so the two never show at once.
- 820 ms: the first player's name comes in (420 ms ease-out, from 4 px below).
- 880 ms (840 after the roll starts): the list comes in (opacity 420 ms ease, up from 24 px over
  560 ms on `cubic-bezier(.23,1,.32,1)`), the highlight already on the live ball.
- The dial circle's gap goes with the tee: its two ends grow back together over the ring's fade
  out (70% → 100% of the flash, 858 → 1226 ms after the roll starts, the flash's own ease-out),
  so the line closes in round the landed ball as the ring goes. It is read off the ring's own
  value, so the two never drift (6b). The dashes stay put; only the ends move.
- 1700 ms (1660 after the roll starts): the tee ring is gone, the Fix a score pen shows and the
  chevron with it.

### 4. Your turn, someone else's turn

There is no "you" on this screen (GLOSSARY: game state is the same on every phone; the app does
not need to mark which player is you). The live ball is whoever's turn it is.

- The live ball at twelve o'clock shows its putt count printed on it, or the venue logo at 0.
  Every other ball shows the player's initial. Only the live ball is ever on screen; next up waits
  just past the right edge (54°), the ball that just played just past the left edge (−54°), the
  rest under the screen (180°).
- The label: the live player's name alone (VoiceOver: the spot reads "Name to putt, …").
- The highlight (white 16%, radius 12) on the live player's row; that row's name is 700, its
  strokes show the count so far.
- Rows that are still to play the hole show "–"; rows done with it show their strokes at 60%
  with the hole's vs par ("−1", "E", "+2"; a real minus sign).

### 5. A stroke counted

The live ball's count goes up by one. The ball tumbles over (`hitPlan` / `hitPose`): one whole
turn (70% of the time, 760 ms) or two (30%, 980 ms), ease-out cubic, about an axis whose way of
travel is left or right (0 or π) ± 0.5 rad and tilted ± 0.25; it nudges 3% of its size along the
way it goes (`0.03 · sin(πu) · (1 − u)`). The new count swaps in while the print is round the
back (the walkthrough's `flip`): the dial watches the ball on the UI thread and shows a new print
only once the print's centre faces away (more than 120° round), so a count never changes in
view. A stroke mid-tumble carries on from where it is, about the same axis. The row's strokes
change at once.

The same holds for every change of print: a ball out of sight changes at once; a still ball in
view whose print changes for another reason (a fixed score, or the same ball starting the next
hole, below) tumbles once so the print can change round the back.

### 6. A ball holed, the turn passing

`activeBall` changes. Every ball rolls one place round the dial, all the same way
(counter-clockwise on screen: up the right, over the top, down the left, under), 760 ms each, at
once (3 to 4 3D balls rolling together):

- the holed ball rolls off to the left (0 → −54°); its count turns into its initial when its
  print is round the back (or once it is out of sight);
- next up rolls in from the right (54° → 0); its initial turns into its count (0: the logo);
- the ball under the screen that is now next up rolls round to 54° (out of sight);
- the one that was at −54° goes under (out of sight).

Angles only ever go down, so a ball never rolls back across the screen. A ball that is both the
one that just played and next up (2 players, or the sensor taking a different ball first) rolls
off to the left like the others, then 820 ms after the pass it is parked, out of sight and without
motion, at the next-up spot.

The sensor decides (GLOSSARY): if a ball other than next up strokes, it becomes the live ball and
rolls in the same way from wherever it is.

When the ball's last stroke comes in the same update as the pass (at 5× and 20× a stroke and the
cup at once, or a stroke and another ball's), the ball tumbles as it rolls off: first its final count shows round
the back, then its initial.

The label: the old name fades out and lifts 4 px (160 ms CSS ease-out; only the fade under Reduce Motion), gone before the new one starts; the new one fades in from 4 px below, 360 ms ease-out after
240 ms (once the ball that played has cleared the spot). The highlight glides to the new row:
`min(620, 380 + 50 × (rows moved − 1))` ms on `cubic-bezier(.32,.72,0,1)`. The holed row dims to
60% (320 ms ease) and its vs par shows. The whole turn as one timeline: 6b.

A turn starts on the tee (DECISIONS › A turn starts on the tee), so this whole pass happens in
two halves, with the wait (6a) between them, unless the next ball was already put down early.

### 6a. Waiting for the ball on the tee (`activeOnTee: false`)

When the ball in play is done, the next ball is up but not in play until it is put on the tee.
Not designed; the look built here is confirmed (owner, 18 Dec). Built from Round not started's parts, so every turn
starts like the round did.

- **The ball that played rolls off** to the left (0 → −54°, 760 ms, as in 6) and the ball after
  it under the screen goes under. **The live spot stays empty**: the up ball waits at next up
  (54°, just past the right edge) showing its initial. No ball is on screen.
- **The tee comes back** with the name, on the turn's beat: the dashed white tee circle (as Not
  started: radius 70 × scale, 2.5 px at 50%, dashes 4.62 / 6.38) fades in on the empty spot,
  360 ms CSS ease-out after 240 ms (`motion.turnLabel`, the label's own timing): at 240 ms the
  leaving ball is about to clear the tee ring (it does at about 250 ms). The dial circle opens its
  gap round it (82) on the same value, in the ball's wake: the two ends pull back from closed to
  the full gap as the ring fades in. The dashes stay where they are; only the ends trim.
- **The label names who's up**: the name comes in as for any turn (360 ms ease-out after 240,
  from 4 px below), with "Place your ball" under it in the subtext style (`body`, secondary), as
  under "Who's first?". Not started uses the same label, with "Who's first?" in the name's place.
- **The highlight goes to the up player's row at once** (the usual glide): the row says who's up,
  as the name does. Its count shows 0; VoiceOver reads "up next, to put the ball on the tee", and
  the spot reads "Name is up: place the ball in the white circle".
- No haptic while waiting.

**On the tee (`activeOnTee` false → true, the same ball):** the up ball rolls into the spot from
54°, 760 ms on `cubic-bezier(.45,0,.2,1)` (the dial's roll), its initial turning into its count
round the back; the ball after it rolls round to 54°, out of sight. The tee circle flashes as the
ball lands, exactly as on the round's first tee (1226 ms: holds until 55%, fully white and 4 px
at 70%, faded by 100%); the dial circle's gap shuts with the ring's fade out (858 → 1226 ms, as on
the first tee). "Place your ball" fades out on the landing: over 100 ms from 680 ms (the buttons'
label swap's out, moved to the landing, with the haptic); its room stays, so the name does not
move. The name and the highlight stay.

**Another ball put down while waiting (a swap):** the new ball rolls in from wherever it is (the
same 760 ms roll), with the tee's flash and the gap shutting with it. The name swaps to it (the old name goes at once, the new
one comes in 360 ms ease-out after 240 ms, alone) and the highlight glides to its row. The
ball that was named stays at next up if it is next in the order; if not, it is put under the
screen without motion (rolling there would take it across the live spot).

**Put down early:** when the ball in play finishes and the next ball is already on the tee, there
is no wait: the turn passes in one go, as in 6.

**Stroke fallback:** a stroke from an awaited ball (the tee missed it), or from another ball,
rolls that ball in as above; it tumbles as it rolls in, showing its count.

**The up ball changes while waiting** (the cup or a later tee reports it done): the spot stays empty; the new
up ball rolls round to next up out of sight and the name swaps.

Under Reduce Motion the balls jump, the tee and its gap fade in at once (200 ms) and fade out as
the ball jumps in (200 ms, no flash); "Place your ball" fades out at once.

### 6b. The turn's choreography

One set of rules for every turn (DECISIONS › Dial choreography). The balls lead: they are the
only thing that moves position on the dial (760 ms on `move`). Who's up comes in as one beat once
the ball that played has cleared the spot (240 ms, then 360 ms CSS ease-out: the name, and while
the ball is awaited the tee and its gap). The landing is the beat everything reacts to (the
haptic, "Place your ball" going, the ring's flash). The tee and the dial's gap are one thing on one pair of
UI-thread values (`useTee`: the tee's fade, and the flash's progress; the gap is read off both,
`screens/round/tee/tee-gap.ts`), so they never drift. Times are ms from the event; "CSS ease-out" is
`cubic-bezier(0,0,.58,1)`.

**The turn passes, the next ball awaited (also a new hole, and after a hole in one's pass):**

| ms | What | How |
|---|---|---|
| 0–760 | The ball that played rolls off left (0 → −54°); the up ball rolls round to next up, out of sight | `move` |
| 0–160 | The old name fades out, lifting 4 px (CSS ease-out) |  |
| 0 | The highlight glides to the up row; the holed row dims | highlight 380–620 ms on `sheet`; dim 320 ms ease |
| 0–460 | New hole only: the nav number rolls up | `out`; haptic `tick` at 460 |
| ~250 | The leaving ball clears the tee ring | |
| 240–600 | The name with "Place your ball" comes in from 4 below; the tee fades in; the gap opens | 360 ms CSS ease-out, all three |

**The ball put on the tee:**

| ms | What | How |
|---|---|---|
| 0–760 | The up ball rolls in (54° → 0); the ball after it round to next up | `move` |
| 0–674 | The tee ring holds (50%, 2.5 px) | the flash: 1226 ms, linear |
| 674–858 | It brightens to white and 4 px as the ball comes in | CSS ease-out |
| 680–780 | "Place your ball" out | 100 ms |
| 760 | The ball lands: haptic (`thud` yours, `soft` another's) | |
| 858–1226 | The ring fades out and the gap shuts with it | CSS ease-out, one value |

**A swap while waiting:** as on the tee, but the name is new: the old name goes at once and the
new one comes in alone (240–600 ms, as any turn), and the highlight glides.

**Put down early (no wait):** the turn passes in one go: the ball that played rolls off as the
next rolls in (0–760 ms), the name on the beat (240–600 ms), the highlight at 0, the
haptic at 760. No tee, no gap.

**The round's first tee** (3, from `teeGo`): the roll and the flash start together at 40 ms, so
the ball lands at 800 and the gap shuts with the ring's fade out at 898–1266; the label at 820
(420 ms ease-out), the list at 880; the pen at 1700.

**A hole in one:** the label fades out (220 ms ease-out, drops 6) and the dial line fades out as
the hole opens (240 ms ease-out from 60 ms); both come back at the pass (the line over 300 ms, the
label with the next name on the beat), and the next turn plays as above (hole-in-one.md).

**Interruptions** carry on from what shows: a tee coming back fades from whatever is visible (a
flash or a fade out cut short); a ball put down mid fade in lets the fade finish under its flash;
if the tee goes without a ball landing (the up ball gone, the round over), it fades out over
200 ms (`motion.tee.out`) and the gap shuts with it.

### 6c. Rolling the ball with a finger

The ball resting in the live spot rolls under a finger as on Your name (DECISIONS › Spin the ball in
the round). The touch area is the ball's circle. On the ball it goes before the page swipe,
also while a stroke or a changing number has the ball (that touch does nothing); with no ball in the
spot, a swipe there turns the page.

- Drag, lag, fling, coast, settle and clicks are all Your name's.
- A stroke, the pass or a new hole takes over at once, from the ball's turn and speed: the player's
  roll fades into the game's and is gone as that one ends. No timing above changes.
- It goes home in 0.3 s when the hole picker or Scores opens, or a hole in one starts on it.
- Reduce Motion: the player's own roll stays; the game's jumps clear it.
- VoiceOver: no focus stop of its own.

### 7. The cap reached

At the venue's cap (`strokeCap`, 15) counting stops: later strokes leave the count at the cap.
Nothing else happens: the ball stays live and the turn stays with it until it is holed, another
ball strokes, or it turns up at a later tee (DECISIONS › The stroke cap counts, nothing is forced).
Nothing on screen shows the cap.

### 8. Moving to the next hole

When the last ball is done with a hole, `currentHole` goes up and the first ball in turn order
is up, awaited on the new tee (6a): the last ball rolls off, the spot stays empty with the tee
until the first ball is put down. "Hole N" changes in place; the nav number rolls up to the new hole (the column of
numbers slides 50 per hole, 460 ms `cubic-bezier(.23,1,.32,1)`). The rows go back to "–" (the
new live ball shows 0) at full opacity (320 ms), and the highlight glides back up to the first
row (the longer glide, up to 620 ms). The dial does what it does for any turn.

If the ball that finished the hole is also first on the next one (the sensor took balls out of
turn on hole 1), it rolls off like any other, is parked at next up 820 ms later, and rolls back
in, its count started again (the logo), once it is on the new tee.

### 9. A ranking change

In round does not reorder anything: the rows stay in turn order and never move (`Ranking` board:
"nothing scrolls, the highlight glides to the next player"). A change in the standings shows only
as the vs par numbers. The ranking itself (`game.ranking`) is for Results and Scores.

### 10. A hole in one

A new entry in `game.holesInOne` while this screen is showing the hole plays the Hole in one
moment over the screen (docs/screens/hole-in-one.md). The hole opens under the ball and the ball
drops in. Each one also gets its coupon (with the venue's coupon off, or its coupon already used,
"Hole in one!" in the venue's text colour instead). The screen holds the turn on that ball, in the spot, until the moment passes it on, and then
the dial rolls as on any turn (the next ball is usually awaited: 6a). A hole in one from a ball
that was still awaited (the tee missed it) first rolls it in, and the moment starts once it is
still. A relaunch does not replay old ones.

### 11. The round ending

`status` becomes `ended` (every ball has finished the last hole, or `roundEnded`). As in the
walkthrough (`advance` on the last hole, then `endT`), the turn passes as on any hole: the last
ball rolls off to the left and its name goes; the list keeps the last hole's strokes and vs par
(in its turn order) and the highlight fades, as nobody is to putt. 900 ms later the screen moves
to Results with the Glide. (The walkthrough also rolls the first player in on a new hole 1: the
prototype wraps round to hole 1, which a real round does not.) Results: `docs/screens/results.md`.

### 12. A late joiner

- This phone joining a round that is under way: it goes through Join, Pick your ball, Your name
  and Your group like anyone (DECISIONS › Joining late), and Join the round brings it straight to
  In round as it is: no Not started, no landing, no sheet; the balls in their places, the list
  shown.
- Another phone joining mid-round: its ball's row and initial change to the typed name as the
  events come in (the dot's initial and the dial ball's print follow). Nothing else moves.

### 13. A relaunch mid-round

The store saves the join code and whether this phone had gone on to the round. On relaunch it
joins again and the app goes Join → Your group → the round without the Glide (the screens are
just there), and the round screen shows the state as it is (as for a late joiner). A phone that
had not pressed Join the round lands on the setup step it was on, with the earlier steps under it
(`resumedRoutes`, `course-flow.ts`): Pick your course until this round has a pick (PAR), then Pick
your ball until it holds a ball, Your name until that ball has a name, then Your group.

### 14. Reduce Motion

The walkthrough's rule: nothing moves, scales or spins; opacity and colour still fade (200 ms).
The fades are played even though Reanimated skips timings under Reduce Motion by default
(`evenWhenReduced`, the shared motion helpers).

- The balls jump to their new places and turns; no tumble. The count or initial changes at once.
- The highlight jumps; the label appears at once.
- The sheet fades in and out (200 ms) instead of rising; the scrim fades.
- The round starting: the text fades; the list fades in (200 ms, no slide); the ring flash is cut:
  the tee and its gap fade out (200 ms) as the ball jumps in.
- Waiting for the ball: the tee and its gap fade in (200 ms) at once and fade out (200 ms) as the
  ball jumps in; "Place your ball" fades out at once.
- The ring's number fades to the next (200 ms) and the played arc jumps; pressing the centre only fades.
- The Glide is opacity only (as everywhere).

## Navigation

- Your group → Join the round → this screen (Glide forward). Not started or In round, whichever
  the round is in.
- The Your group button (top left): Your group during the round, a page pushed over this screen
  with the Glide (docs/screens/group-in-round.md); × or Back to the round glides back. The round
  goes on underneath; a hole in one meanwhile is missed and plays on the way back if it is still the
  latest and its hole is still being played, and Results waits for it to close.
- The Scores tab (right in the nav) glides Scores in from the right once the round is on; the
  centre glides the hole back (docs/screens/scores.md). Before the round starts that tab is Stats,
  opening Stats over the round (docs/screens/stats.md).
- The centre always leads to the hole, never to Scores: from Scores, and from Order or Stats over the
  round, even when Order was opened from Scores.
- "Hole N" and the pen open the hole picker on this screen; ✓, the title, the ring, the Scores
  tab and Order close it and send; × closes it and sends nothing (docs/screens/fix-score.md).
- Order (left in the nav) opens Order over the round (docs/screens/order.md), with the hole
  picker open too: it saves the picker's changes first. Stats opens only before the round starts.
- The round ending → Results → Return balls → Join a round.
- A sideways swipe goes to the page beside this one in the nav: right to Order, left to Scores (Stats
  before the round starts); from Scores, right to the hole. The dashed dial circle fades out with the
  finger, gone after 72, and back with the page (`dialCircleGoneAfter`). Not with the hole picker open or during a
  hole in one or its coupon (DECISIONS › Swiping between pages and back).

## Shared components

| Component | API | Used later by |
|---|---|---|
| `Sheet` (`components/sheet/sheet.tsx`) | `open`, `onClose`, `labelledBy`, children; `SheetTitle`. Scrim + floating card, the venue's sheet gradient; rises 500 ms / falls 340 ms on the sheet curve; reduced: fades. | Your group during the round's help, Results' close warning, Order's sheets |
| `TeeCircle` (`screens/round/tee/tee-circle.tsx`) | `x`, `y`, `scale`, `shown` and `ring` (`useTee`'s values: its fade, the landing flash) | Not started, and the empty live spot while a ball is awaited (`useTeeCue`) |
| `DialCircle` (`components/dial/dial-circle.tsx`) | `radius`, `gap` (the cut round the tee), `open` (a UI-thread value: how much of the gap, 0–1, `useTee`'s `gap`), `hidden` (Hole in one fades it: out 240 ms ease-out after 60, back 300 ms; reduced 200 ms) | Round, Hole in one |
| `BallDial` (`components/dial/ball-dial.tsx`) | `balls` (id, colour, glyph), `live`, `next`, `previous`, `phase`, geometry; a `spin(ball)` handle for a putt. 3D `Ball`s on one Skia canvas, moved by one UI-thread frame callback that does nothing at rest. | Round; the Hole in one moment takes the live ball from it (`lend`) |
| `RankList` (`screens/round/hole/rank-list.tsx`) | `title`, `column`, `rows` (name, initial, colour, value, note, done, bold), `active` (highlight row or null), `visible` | Results' leaderboard (value = total, note = vs par) |
| `BallDot` | (existing) | Scores header, Results |
| `BottomNav` centre `{ kind: 'round', hole, holes, started, onPress }` | The ring (`CentreTab`), the hole number rolling in it and the progress ring round it; a button once the round has started; `onPress` closes the hole picker | Scores (`active: 'scores'`, both rings and the number dim and it leads back), Hole in one, Return balls, Order |
| `ScreenHeader` | new: `titleKey` (a title that changes without the swap, "Hole 2"), `onTitlePress` + `chevron` + `open` | Scores (`sideTitle`), the hole picker (the title opens it) |
| Ball glyph prints (`components/ball/glyphs.ts`) | `glyphPrint(venue, text)`: a digit or initial in the venue's display font (Unbounded 800, New Kansas Bold for Tap Ins), cached per face | Results' podium balls, Return balls |

## Reaching each state (dev panel)

- Not started: Dev panel › Join a new simulated round, then Pick your ball, Your name, Your group,
  Join the round. Autoplay is paused, so the round waits. Quicker: the dev strip (DEV, on every
  screen) on Join › → Round, or on Pick your ball › Skip to the round.
- The round starting: Sensors › Ball on tee 1 (or Autoplay 1×; the first tee comes after the
  simulated phones join).
- A stroke, holed, a hole in one, a count at the cap: Sensors · turn › Stroke, Holed, Strokes to the cap, and
  Hole in one · coupon › Hole in one (holed before any stroke), for the live ball. Pause autoplay
  first. Or, to watch it happen, the dev strip on the round: Tee 1 / Stroke, Holed, Hole in one,
  Coupon HIO (the coupon moment, whatever the round has had), Next hole, Last turn, Replay, End,
  and autoplay's ❚❚ / 1× / 5× / 20×.
- Turns passing, new holes, the end: Autoplay 1×, 5× or 20×; End: balls returned / desk.
- Waiting for the ball, on the tee, a swap, early: pause autoplay; after Holed the dev strip shows
  Tee (the up ball onto the tee) and Other (the ball after it: a swap while waiting; while a ball
  plays, an early tee, so the next Holed passes straight on).
- A late joiner: Autoplay until the round is on, then Leave and join the code again from Join a
  round (or "New round, join it on Join"), through every step to Join the round.
- Another phone joining mid-round: Phones joining › Phone joins (while there is an open seat).
- A relaunch: close the app from the app switcher and open it again.

## Differences between the boards (built as the walkthrough)

- **Not started header**: the All screens boards show a Minimise chevron and a More options
  button; the walkthrough (and the In round board) show the Your group button and the pen,
  hidden until the round is live. Built as the walkthrough, but with the ? (the instruction
  video) in the pen's place until then (the owner: no empty top right between Your group and
  the round). Confirmed (owner, 18 Dec).
- **Not started's label** (owner, 14 Dec, newer than the boards): the boards' sentence under the
  tee and the (i) in it are gone; the label is a tee wait's, "Who's first?".
- **Not started zoom**: the All screens Not started boards draw the tee and the dial 1.1× larger
  (tee centre 244); the walkthrough uses the round's own dial (centre 246, scale 1), so the first
  ball lands in the tee circle with no jump. Built as the walkthrough.
- **List header gap**: 12 on the In round board, 16 in the walkthrough. Built as the board (12).
