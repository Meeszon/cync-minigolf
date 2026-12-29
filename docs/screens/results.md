# Results (plan step 4.10)

Results comes after the round (`/results`): the round screen goes there 900 ms after the round
ends, or at once if it was already over on arrival. Three steps on one screen: the podium, against
par (the race), the leaderboard. The last button ("Home") leads on to Return balls (4.12).

Sources: All screens › `Results` (Results-Podium.dc.html: the podium, its `SIZES`, the reveal
`P8`); App walkthrough › `Scr_res` and its `RF` module (the step track, the flyers, `raceCourse`
and `spreadC`, the leaderboard's bars and flags, the fireworks, the full scorecard). Numbers are
artboard points (390 × 844) and milliseconds. Where the two differ, this follows the walkthrough
(see "Differences").

## Where every value comes from

The screen counts nothing. `src/screens/results/results-view.ts` (with each part's `podium/`, `race/`, `leaderboard/` `*-view.ts`, with the words from the catalogue's `results`) picks, places and words (the
players and the winner or tie are `resultsPlayers` and `outcomeOf` in `src/domain/results.ts`); every
number comes from `gameState` and `fieldPlace` (`src/domain`).

| On screen | From |
|---|---|
| Place order, places (ties share: 1, 1, 3) | `game.ranking` |
| Totals, vs par | `game.scores[ball].total`, `.vsPar` |
| Names, initials, dot colours | `game.players`, `round.balls[].colorName` → `ballColors` |
| Headline ("Mike takes it!", or "It’s a tie!" for any tie; always one line: a longer one is drawn smaller, `FitLine`) | the players placed 1st |
| The race: each line after every hole | `game.scores[ball].running[]` (new: `{ total, vsPar }` per course hole over the counted holes; a hole that does not count keeps the one before) |
| The race's leader (the small crown) | lowest vs par at that point; ties go to the final place order |
| The leaderboard's bars | `scoreField.totals` (new: the round service's `scoreField()`; the simulator makes one up per course and seed) |
| A flag's place in the field ("You · 12th", "#1,284"), the player count | `fieldPlace` and `fieldSize` over `fieldWith(field, the group's totals)`: the service's field leaves the group out, so the leaderboard adds it (place = 1 + players with fewer strokes, never past the count) |
| "You" | the ball this phone claimed (`claimedBall`) |
| The full scorecard | `scoresView(game, round, SCORES_COPY)` (`components/scores/scores-view.ts`, Scores' grid) |
| The leaderboard's heading, its lit bar | The claimed ball, else the group's best player (`leaderboardOf`). `percentBeaten`: the players with more strokes (`fieldBeaten`; a tie isn't a win) as a share of the other players, `fieldSize` − 1 over the same field as the place. A whole number, at least 1% when anyone was beaten; 100% only when every other player was, else at most 99% |

## Layout

- **Header** (`header/results-header.tsx`): `ScreenHeader` "Results", Share on the right. On the left:
  on the podium the × ("Close"), which opens the close warning; on against par and the
  leaderboard a chevron back ("Back"), which goes to the step before (as a swipe back or a tap on
  that step's bar: the same step change, flyers and all). The two cross-fade in place
  (`HeaderSwap`) as the step changes.
- **Close warning** (`header/close-results-sheet.tsx`): the shared `Sheet` in the help sheets' style:
  caps label "Close results?", the line "You won’t be able to open these results again.", and
  while the balls are still out "Next, bring your balls back to the front desk." (not on a day
  pass, where more rounds can follow; owner, 21 Dec); then "Close
  results" (`PrimaryButton`, 24 under the lines), which does what Home does, and "Stay" (a 44
  tall `TextButton`, 10 under it), which only closes the sheet (as a tap on the scrim does). The
  sheet goes over everything, the header included; it starts down and the screen glides on 120 ms
  later.
- **Step track**: 44 tall under the header, three bars 3 tall (radius 2), 6 apart. Steps done and
  current are white, the rest 24% white; the colour fades in 200 ms. Each bar is a button: another
  step goes there, the current one replays.
- **Stage**: the room between the track and the buttons. A step's heading (Lexend 700 28/34,
  −0.5) is 8 under the track; the step's body is centred in what is left (at least 8 above and
  below).
- **Buttons**: the primary button 12 under the stage ("Next: against par", "Next: the
  leaderboard", "Home"), then "See full scorecard" (a 44 tall text button) 8 under it, on the safe
  area's bottom.

### Podium

Columns left to right: 2nd, 1st, 3rd (two players: 2nd, 1st). Sizes by player count (board
`SIZES`, 2 to 6 players): the winner's face 104 / 92 / 88 / 84 / 76, the others 84 / 72 / 68 / 64
/ 58; the winner's block 176 / 168 / 156 / 144 / 128 tall, 2nd at .72 of it, 3rd at .54. Column
gap 8. Over the winner's face the crown (36 × 28, 30 wide with six). Face, then name 12 under,
score 2 under that, then the block 8 under (radius 20, the place number 48 for 1st, 32 others).
The base: 14 tall, 12 wider each side, radius 8. 4th place on: a list 12 under the base (rows 48,
46 with six; padding 8; place, dot 28, name, total).

On a short screen the step gives up points until it fits (`fitFor`, which counts larger text too): first the blocks (all
in the same shares, never below 55%), then the list's rows (never below 36), then the faces (never below 55%).

### Against par

Everyone starts level at the tee; under par goes up. y labels in a 30 gutter on the left ("Par",
"−2", "+3"); totals beside the balls on the right (26 gutter). Plot 26 under the heading's room and
34 over the hole numbers; its height is what the stage leaves, held between 180 and 400. Lines 2.5
wide in each ball's colour, the best on top; grid lines 10% white, par 30%, every
1, 2, 5, 10, 20 or 50 strokes by how far the scores run (`gridStep`). Each ball is a 28 dot
with a 2 ring at the line's head; balls closer than their width spread evenly round their middle
(`spreadC`). A small crown (18 wide) floats 22 over the leader.

Hole numbers under the plot: every hole when there are 26 points a hole, else the even ones; while
replaying the hole being played is bold and its neighbours make room.

### Leaderboard

The heading is the result, in the step heading's style: "You beat 34%". 8 under it, quiet (Lexend 400 15/22), it reads
on: "of players here in the last 30 days". With no ball claimed it names the group's best player ("Kim beat 34%"; the
first of them on a tie). For a player who beat nobody it is "1,139 players" with "Here, in the last 30 days". Both are
one line at 375 wide; a long name may wrap, only before "beat" (a no-break space in the catalogue holds the number).
While only the own group is in the field there is nobody else to beat: "First group here" with "in the last 30 days".

The chart: the field's totals as bars (26% white, radius 3 at the top), fewest strokes on the right, ±2.7 deviations
wide with the tails in the end bars; a base line 34% white. Only the bar of the player in the heading is lit
(94% white), at least 4 tall so it shows in the tails too. Each total in the group is a flagstick (2 wide, 70% white)
standing on its bar, its balls stacked on top (30 apart) and its place over them (Lexend 600 13).
Flags step up so that no labels or balls touch, with at least 8 between a flag's label and the
balls of the flag stepped over it (owner, 21 Dec: at 430 wide "#225" sat right under "You · #136"). Where that leaves
the bars under 100, the steps close up to the least that keeps those 8; where even that does not fit (six neighbours on a
short phone) they close up until label and ball just touch. A label near a side slides in over its flag, at most 16 past
the chart. A bar is 3 to 24 wide: totals spread wider than the chart can hold share bars. Chart height 200 to 380 from what the
stage leaves. A screen reader hears the heading and its line, then the chart as one image (the field, the period, that
fewer is better, each player's strokes and place); the row under the chart is left out of it.

One row stands under the chart, 6 below it (Lexend 400 12/16, 62% white): "More strokes" at the left end, "Fewer
strokes" at the right end.

### Full scorecard

Over Results: the venue's ground, a header with × and "Scores", and Scores' grid 18 under it.

## Motion

- **Podium reveal** (tied players rise together, and the first column never waits for a place nobody has; from the screen's first frame as it arrives, and on a tap on the podium or its
  bar): 300 ms in, a column every 950 ms (3rd, 2nd, 1st). Its block is wiped in from the bottom over
  700 ms (cubic-bezier .33, 0, .15, 1), its number staying put; 450 ms in its face, name and score
  come up 8 points (500 ms). The crown drops 10 points 380 ms after the winner's face
  (600 ms), the headline comes up after it (700 ms), a shine crosses the crown 700 ms later (1 s).
- **Fireworks**: 300 ms after the crown has landed. Five opening bursts round the crown, then idle
  ones up to 2 minutes; they keep off the blocks, the base, the list and the buttons. They stop on
  leaving the podium. On the leaderboard, three short ones when your place in the field is top 3.
- **Changing step** (Next, the track, a sideways swipe): the old step fades out
  (140 ms, 12 points the other way; 40 after a swipe, on from where the finger left it), the new one fades in 80 ms later (260 ms, from 24 points). The
  balls fly from where they are on one step to where they are on the next (560 ms forward, 420 ms
  back, on the move curve), growing or shrinking with their rings and initials; the steps' own dots
  hide while they fly and show in the frame they land.
- **A swipe follows the finger** (owner, 29 Dec): after 12 points sideways (8 up or down first and it is not a
  swipe) the card moves with the finger, 1:1, and fades towards 40% over 240 points. Letting go past 72 points, or
  with a flick of 350 points a second the same way, changes step; the card waits where it was let go until the balls
  are measured there. Otherwise, or when the touch is cancelled or flicked back, it springs back (400 ms, damping
  0.8, with the finger's speed); it can be caught again on the way. Past the podium and the leaderboard it gives 30%.
  A swipe while a step is still changing moves nothing and asks for the step after. Next, Back or the track during a
  drag takes the card from the finger. A swipe can start anywhere at the stage's height, on the chart
  too and up to both screen edges (owner, 29 Dec; on the web not in the side margins, where the browser's own back
  swipe starts); a finger held still on the chart first picks holes and never changes step. Nothing moves under the scorecard or the close warning.
- **The race replay** (120 ms after the balls land, the first time the step is reached, and on a
  tap on its bar): 650
  ms a hole (smoothstep each); more than 9 holes play at the 9-hole spacing (480 ms a hole) with the
  view following the balls, then ease back to the whole round (900 ms). Coming to it again (either
  way) it shows at rest. A tap on the chart picks a hole (a hairline, the totals then) and keeps it. A finger held
  still for 150 ms (within 7 points) picks the hole under it at once, without a haptic, and then drags through the
  holes; moving sooner is a swipe and picks nothing. Letting go past the last hole goes back to the whole round. While
  the race replays the chart only swipes.
- **Leaderboard**: the bars rise (620 ms) while the balls fly in; on landing the stems drop (380
  ms) and the labels come up (280 ms, 100 ms later). Its replay drops the balls in from 24 points,
  left to right, 110 ms apart.
- **Full scorecard**: in 300 ms fade and 380 ms rise of 24 points, out in 200 ms.
- **Reduce Motion**: no reveal, replay, flyers or fireworks; a step fades in over 200 ms.
  A swipe still follows the finger, and springs back without a bounce.
- **Haptics** (DECISIONS, Haptics): a soft one as each block but the winner's lands, a success as the crown lands (at once under Reduce Motion), a tick as each new step lands.

## States

- No score field yet: the leaderboard shows only the heading "The leaderboard". Failed to load: under it "Couldn't load
  the leaderboard. Check your connection." and Try again (`LoadFailed`).
- Out of the round (left from the dev panel): back to Join a round.

## Differences

- The walkthrough's last button is "Save my round", which the app does not have; the board's post-save label "Home" is
  used. Home and × (once confirmed) glide on to Return balls, or straight to Join a round (leaving the round) when
  the balls are already in (`return-balls.md`). On a day pass, once another phone has started the next round
  (`nextRound`), they lead to that round instead: Pick your course where the venue has courses, else the round, with
  the same ball and name (`homeTarget` in `results-view.ts`; owner, 21 Dec). The page keeps showing this round's
  results while it glides out. If the next round can't be reached, Home goes on to Return balls as before.
- Share glides to the Share page, built ahead of M2 (`docs/screens/share.md`).
- The walkthrough's close warning ("Close without saving?": "You won't be able to open these
  results again. Save your round to keep them.", Save my round / Close without saving) offers
  saving, which the app does not have. Ours keeps its first line, drops saving, and says what comes next; Home
  does not ask (see DECISIONS).
- The walkthrough's Results header keeps the × on every step; the chevron back on the later
  steps is the owner's (7 Dec).
- The leaderboard's tooltips (a tap on a bar) are dropped (owner, 18 Dec).
- Ties are not designed: tied players share the place number, the block height and the crown
  (owner, 18 Dec).
