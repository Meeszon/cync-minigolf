# Fix a score: the hole picker (plan step 4.7, redesigned 10 Dec)

Fix a score lives on the round's screen (`/round`), on the hole view. "Hole N" (the title) or the
pen opens the **hole picker**: a scrub rail of hole cards in the dial's place and − the count + on
every row of the list. The ✓, the title, the nav's ring, Scores or Order closes it and sends what
was changed; the × closes it and sends nothing. No pop-up, no new screen.

Sources: the `Ranking` board's 10 Dec "hole-picker prototype r6" (In round), `WIP-EditPutts`,
transcribed in the design brief (`design-canvas/project/BRIEF-10dec-round-and-stats.md` › B).
Numbers are artboard points (390 × 844) unless they say otherwise. This replaces the 24 Nov
editor (‹ › beside the title, an intro where the dial was, × and ✓, "Undo changes on hole N").

## Where every value comes from

Every score comes from `gameState` (`src/domain`). The screen counts nothing: what a player sets
with − and + is a **draft** (per ball and hole) that lives only on this phone while the picker is
open (owner, 14 Dec: "sent on close"). Closing sends each changed score through the round service
(`fixScore`); it comes back as a `scoreFixed` event, so the list, Scores and the dial show it from
the game like any other score. The view is `src/screens/round/fix/fix-view.ts` (pure, tested); the
state `use-fix-score.ts`; the rail `hole-rail.tsx` (cards `rail-card.tsx`, caption
`rail-caption.tsx`), its per-frame math `hole-rail-frame.ts`.

| On screen | From |
|---|---|
| The cards | every course hole, in order |
| Cards that can be centred | the first course hole to `game.currentHole` (once ended: the last hole played) (`fixRange`) |
| The hole it opens on | the hole being played, unless the caller names one (`start({ hole })`) |
| "Now" on a card | `game.currentHole` (no card after the round) |
| The dot on a card | any score on the hole differing from what the sensors counted (`sensed`), sent or in the draft; the same rule as the line under the number |
| Rows, their order, names, dots | `game.turnOrder`, `game.players`, `round.balls[].colorName` |
| A stepper's count | the draft if there is one, else `scores[ball].holes[hole].strokes` |
| The line under a count | the count away from `scores[ball].holes[hole].sensed` (what the sensors counted, kept beside any fix): a fix, drafted or sent |
| A dash | no strokes, where that is not a count (a skipped hole, a ball still to play the hole) |
| − / + limits | `fixLimits` (below), the cap from the venue's rules (`strokeCap`) |
| The caption | the centred hole: the hole being played with an earlier one to go to, or any other hole |

**Limits** (`fixLimits`):

- a hole the ball is done with (holed, left): 1 to the cap. A skipped hole (left with no
  strokes) shows a dash; + makes it 1.
- the hole the ball is playing (its turn, or strokes counted out of turn): 0 to the cap, so a
  stroke counted by mistake can go. The domain takes a fix to 0 only here (DECISIONS › Fix a
  score).
- a hole it has not played yet: a dash, − and + both faded.
- the cap: 15 (DECISIONS › The stroke cap counts, nothing is forced). A fix to the cap on the hole
  being played does not finish it: the ball plays on, and its later strokes are not counted.

## Layout

**Header** (Round A's `RoundHeader`; listed here so the picker reads whole): the title "Hole N"
follows the centred hole, its chevron turned 180° while open; the pen becomes a white ✓ (44 round,
venue ink check) and Your group an × (`dismiss`, "Close without saving"), both with the header
swap.

**The rail**, where the dial was: it and its caption centred together in the band from the hole
block's top to 24 above the list's heading (`roundGeometry().railTop`), full width.
- A horizontal scroller, 30 above and below its cards. Each card sits in a 76 × 108 slot; the
  first and last slots are centred by side room of half the width less 38.
- Edge mask: the rail fades out to both sides (transparent → solid at 22% and 78% → transparent).
- A white triangle above the centre card: 12 wide, 7 tall, pointing down, 22 from the rail's top,
  90%.
- Card 64 × 92, radius 18, a centred column 8 apart: the hole number on a 30 tall line (display
  700 30, tabular, line-height 1: the font's own line box centred on it, as a browser does, so no
  per-font offset; the text keeps that box's height, 37.2 in Unbounded, as iOS clips a text to its
  frame and Yoga would squeeze it to the 30 line, cutting off the round bottoms), then the tag line (9 px, 600, caps, 0.9 tracking, 75%, 12 tall): "Now" on the
  hole being played. On every other card the tag line is empty and 0 tall, the gap stays, so the
  number sits 6 lower: its line at 21–51 on the Now card, 27–57 on the rest.
  - centred: white, the number in the venue ink;
  - played, not centred: white 12%, white number;
  - later holes: no fill, a 1 px ring at 18%, the number at 50%; they take no tap and the rail
    cannot reach them (it stops at the hole being played);
  - a hole with a fixed score (or one changed here): a 5 px dot 8 from the top right, in the
    number's colour.
- Every scroll frame, on the UI thread: t = min(1, distance from the centre / 230); the card
  scales 1 − 0.3 t, opacity 1 − 0.55 t.
- Colour: the card nearest the centre is the centred one, live as the rail scrolls; its fill and
  number cross-fade to centred (160, CSS ease-out) and the one before fades back. The next card
  takes over 4 past half way, so a finger resting there does not flicker it. On opening the
  colours are set without the cross-fade.
- A `tick` each time a new card becomes the nearest, at the moment its colour flips: while
  dragging, coasting and snapping, and on a tapped card's glide (one per card passed). At most one
  per 40 ms; ticks in between are dropped, not queued. None on opening, none for a drag that ends
  where it began.
- **Caption** under the rail (at least 44 tall, 32 in from each side, Lexend 15/22 at 85%,
  centred), its line halfway between the cards' bottom and the list's heading for every player
  count (`roundGeometry().captionTop`), live with the white card (each card carries its caption, so the list need not
  re-render):
  - on the hole being played: "**Swipe** back to fix an earlier hole." (on hole 1, with nothing
    to swipe back to: "Fix a score with − and +.");
  - on an earlier hole: "Fix a score with − and +." (the same line as hole 1's, so going from one
    to the other does not cross-fade).
  - A change does not change the caption: the card's dot marks the hole.

**The list** keeps its bottom (`RankList`) and follows the centred hole; its rows grow from 44 to
52 (`fixLayout.rowHeight`), up, as far as the rail keeps its cards and caption
(`roundGeometry().fixRowHeight`: the rail may lose its 30 padding to them). Per row: the dot and
the name (no bold, no dimmed row while open); in place of the vs par and the count, the stepper
(`ScoreStepper`): − (a 52 button with a 44 circle, white 12%, an 18 icon at 2.4), the count 34 wide
(display 700 16, centred from the font's metrics; a dash is a drawn 9 × 2.5 bar), + likewise. The
stepper reaches 8 into the row's right padding (the circle 8 from the row's edge). No dot under the count while open. The turn
highlight fades out.
- **Edited** (owner, 15 Dec): a count away from what the sensors counted (changed here, or fixed
  and sent before) has a short line under it: 10 × 2, radius 1, the text colour at 50%, centred,
  its middle 17 below the count's middle (clear of the − and + circles). A count as the sensors
  counted it has none. `fixLayout.editMark`.

**The 13 mini**: the band is 35 shorter; the rail and caption (212) centre in what is left. With 6
players, the tightest, the rows grow to 51 and the band is 183: the rail's padding overhangs it by
15 each side, its cards and caption keep their room. The caption's line sits 73 (2 players), 63,
53, 43 and 35/34 (6) from both the cards and the heading; it may overlap the rail's bottom padding,
which still takes the swipes.

**Bigger phones**: the rail and caption already centre in the band, so its extra room is shared
above and below them; the rows stay 52. On SE (375 × 667) the list may stand lower than on the
13 mini (the round's short-phone rule, docs/screens/in-round.md).

**Reading list**: a score a phone fixed on the hole being played shows a 5 px dot at 85%, 6 to the
left of its vs par, on the row's middle (unchanged). Scores' tiles show their dot.

## States

### 1. Opening

From the pen or the title, on the hole being played, nothing changed. From Scores (Round A) the
hole view glides back and comes in already open (`instant`: its parts swap without motion while
out of sight); the caller may name the hole to open on.

### 2. Picking a hole

Swipe the rail: a flick carries on with iOS's own momentum across as many holes as it has in it
(`decelerationRate` 0.995, between iOS's fast and normal) and settles on a hole
(`snapToInterval` 76); a gentle drag settles on the nearest. It stops at the hole being played,
rubber-banding at that end (later cards show but cannot be reached). A tap on a played card glides
it to the centre. The white card, its `tick` and the caption follow the nearest card all the way;
when the rail lands on a new hole the title and the list follow it. The draft is kept per hole, so changes on hole 3
survive a look at hole 5. VoiceOver reads the rail as one adjustable control ("Hole to fix: 3";
swipe up or down).

### 3. Stepping

Each row is its own stepper: − and + step one stroke, with a `tick`; the count pops in (from 6
above at 20%). At a limit the button is at 30% and does nothing. A step away from the sensed count
draws the edited line in; a step that lands back on it is a `tap` instead of the `tick`, and the
line goes (owner, 15 Dec: you feel the fix come undone). VoiceOver reads each stepper as one
adjustable control, ", changed" while it is edited ("Sam, hole 3: 2 strokes, changed"), sent or
not. Stepping back to the game's count undoes the change: nothing is sent for it and the card's
dot goes once no score on the hole differs from the count. Stepping a sent fix back to the sensed count sends
that count as a fix, and the hole shows no dot or line after it (owner, 15 Dec: the dot follows the line). There is no undo button (DECISIONS › Scores page and hole picker).

### 4. Closing (✓, the title, the ring, Scores, Order)

The picker closes and every drafted score that differs from the game's as it is now goes out, each
as its own fix (`fixesToSend`: held to the limits as they are now, so a 0 on a hole finished
meanwhile goes out as 1). A `tap` once every fix has come back ok; a fix the service turns down
shows a toast ("A fixed score did not save. Try again."). With nothing changed, closing just
closes. The steppers fade out holding the numbers they had. Order opens once the picker has
closed; it stays closed when Order goes.

### 4a. Close without saving (×)

The picker closes and nothing is sent; the next open starts from the game. No haptic. The steppers
fade out holding the draft's numbers, as on ✓, so nothing jumps as they go. A fix never makes or takes a hole in
one moment (DECISIONS › Hole in one), and the live ball's new count shows on the dial with its
usual tumble.

### 5. A fix arriving while open (another phone)

A stepper nobody touched here follows the game. A stepper changed here keeps this phone's number;
closing sends it over the other.

### 6. The round moving on while open

The game keeps going underneath (the dial keeps up while hidden). The centred hole stays put; when
the round reaches the next hole the rail can reach one card further and "Now" moves. A ball that
finishes the hole meanwhile goes from 0–cap to 1–cap. A hole in one while open is missed: it plays once the picker closes if it is still the latest
and its hole is still being played.

### 7. The round ending while open

Results waits until the picker closes, so a fix to the last hole is not lost. Fixes after the end
still count.

### 8. Reduce Motion

No scale or movement anywhere: the cards keep their size (they still fade by distance and still
cross-fade their colour), the rail fades in and out over 200 ms, a flick still coasts (it is the
user's own gesture), a tapped card jumps to the centre, the caption and count only fade, the
edited line only fades (no widening).

## Motion

Opening:
- 0 ms: the dial, its balls and the name under the live ball fade out (140, CSS ease-out); the
  list's counts and the highlight fade out (200); the rows grow to the fixing height (300, `out`),
  the list's top going up; Your group and the pen cross-fade to × and ✓;
- 0 ms: the rail fades in from 0, scale 0.96 and 6 above to its place (300, `out`), already
  centred on the open hole; the steppers fade in from 60 ms (280).

Closing:
- the rail fades out (180, CSS ease-out) and settles to scale 0.98; the steppers fade (200); the
  rows shrink back (300, `out`);
- 170 ms: the dial fades back in (280, `out`); the counts and highlight fade in (280).

While open: captions cross-fade in place: the new one fades in rising 4 (200, `out`) as the old
fades out rising 4 (160, CSS ease-out); the count pops on − / + (from 6 above at 20%, 200,
`out`). The edited line draws in as a step makes the count edited: fading in and widening from 40%
(180, `out`); it goes as a step lands back on the sensed count (140, CSS ease-out). Only this
phone's steps animate it: a new hole, a fix from another phone or opening sets it at once.

The ground, the header row, the list's bottom and the nav never move or fade.

## Reaching each state (dev panel)

- A live round: Dev panel › Round › 2–6 › Join a new simulated round, through Pick your ball, Your
  name, Your group, Join the round; then Sensors › Ball on tee 1, Stroke a few times.
- Earlier holes on the rail: Autoplay 5× for a while, then Pause.
- A skipped hole (a dash that can be filled in): covered by `fix-view.test.ts`.
- From Scores: open Scores, then the pen.
- The live ball down to 0: open on the hole being played, − on the live ball's row.
- The cap: + until 15 (+ fades).
- A fix arriving while open: open, swipe to the previous hole, Dev › Sensors › Fix last hole +1.
- The round moving on while open: Autoplay 5× with the picker open ("Now" moves on).
- The round ending while open: Autoplay 20× near the last hole, open the picker before the last
  ball holes; Results comes only after closing.
- Each venue: Dev panel › Venue. Reduce Motion: iOS Settings › Accessibility › Motion.

## Differences from the board

- **No Back to n** (owner, 14 Dec): the board's undo chip went with the bigger steppers; − / +
  back to the count undoes a change, and × drops them all.
- **The colour** switches 4 past half way instead of at it, so it cannot flicker under a resting
  finger.
- **The list and title** follow the centred hole on landing, not live (the board updates them while
  scrolling): re-rendering the list on the JS thread mid-swipe would cost the rail frames. The
  card's colour and the caption are live.
- **Momentum** (owner, 14 Dec): a flick coasts across several holes and settles, in place of the
  board's one hole per swipe (`scroll-snap-stop: always`), so the rail feels physical.
- **A tick per card passed** (owner, 14 Dec), like a picker wheel, in place of one on landing.
- **The caption** cross-fades with a 4 drift, the old one fading out too (the board only fades the
  new one in).

## Shared components

| Component | API | Notes |
|---|---|---|
| `HoleRail` (`screens/round/fix/hole-rail.tsx`) | `shown`, `instant`, `top`/`bottom` band, `cards`, `hole`, `caption`, `onGoTo` | |
| `ScoreStepper` (`components/scores/score-stepper.tsx`) | `strokes` (null: dash), `value`, `sensed`, `min`, `max`, `editable`, `onStep(±1)`, `accessibilityLabel`, `name` | the count pops on its own changes; a `value` away from `sensed` has the edited line, a step onto `sensed` is a `tap` |
| `RankList` | a row's `editor` swaps with its note and count, the trailing box as wide as the stepper; `editRowHeight`: the rows grow to it while `editing` | |
| `useFadeSwap` / `FadeSwapView` | new: `timing` (`out`, `in`, `delay`) | the dial's 140 / 280 after 170 |
| Text variants | new: `railNumber`, `railTag`, `introBold` | |
