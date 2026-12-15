# Stats

Course stats: every round finished at the venue today, this week or this month; at a venue with several courses (PAR), on one course at a time. Built from the board `Stats-Course-Rail` (All screens copy: `Stats-Hole`, view Course) as transcribed in the design brief of 10 Dec (section C), with the walkthrough's Stats code for the rules the brief leaves out (the place format, the crown on ties). Sizes are the artboard's (390 × 844, CYNC); colours and type come from the venue's theme.

## Getting there

- The Stats tab in Join's nav, after the round in Return balls' nav, and on Round not started (owner, 15 Dec: the right tab is Stats until the round starts). Once the round has started the nav's right tab is Scores.
- Only when the venue has Stats (`features.stats`, with the dev panel's override); otherwise the tab is not there and nothing opens it, and `/stats` typed in on web goes back to Join.
- A route (`/stats`) that glides in from the right, where Stats sits in the nav, like the app's other pages (`glideStackOptions`); the screen under it glides out to the left. The nav keeps the look and place of the screen it came from with Stats lit, and holds still while the content glides: Join's ring (+), the ring with the flag after the round, or the round's with the hole number before it starts (`pageCentre`). The centre leads back (the glide reversed); over the round, to the hole. Stats stays lit if the round starts meanwhile.
- Order opens over Stats from the nav, as over any screen (`useOrderCover`).
- From Order's Stats tab: Order closes and the screen under it opens Stats, Stats gliding in as Order goes (2026-12-15). Over Stats itself the tab just closes Order.
- The round under Stats goes on: it is covered as under Your group. Return balls under Stats: if the desk takes the balls back meanwhile, Return balls waits until Stats is gone, then goes on to Join (it does that for any cover).

## Where every value comes from

There is no backend (OPEN: Stats data). Two sources, in `src/stats/`:

- **The venue's history** (`fake-stats-service.ts`, behind `StatsService`): finished rounds generated per day for the last 30 days, seeded by venue (and course) and date, so a relaunch shows the same numbers and today only gains rounds as the day goes on (rounds end between 11:00 and 22:30; only those before now count). 7–14 rounds a weekday, 14–22 a weekend day; 2–6 players (mostly 3–4), each with a different ball colour and a name; vs par from a bell curve round +5.5 (spread 4, between −9 and +28); holes in one 13% one, 2% two per player. A month comes to about 400 rounds and 1,300 players, like the board's demo (1,284). At a venue with several courses each round carries its course (`courseId`): the day's crowd is shared out, the first course busiest (PAR: two thirds Fern, one third Slate), and each later course plays 3 strokes harder on average.
- **This phone's rounds** (`phone-rounds.ts`, `stats-store.ts`): when a round this phone is in ends (every ball has finished the last hole), it is kept on the phone (AsyncStorage `stats.phoneRounds`, a month, every venue): each ball's name, colour, vs par and holes in one from the game state, which ball is this phone's, and the course the round ended on (PAR). A score fixed after the end updates it. The round store forgets the round when the phone leaves it (Return balls → Join), so this is what keeps it for Join's Stats. It is recorded from `round/app-round.ts` (`followFinishedRounds`), whatever screen shows.
- **Your group** is this phone's last finished round at this venue, when it is in the period. Its earlier rounds count like anyone's.

`courseStats(history, period, { now, yourGroup, course })` (`course-stats.ts`) works out:

- **Course**: only the rounds that ended on the course shown, where the venue has several; your group shows on its round's course only.
- **Rounds**: finished rounds in the period. **avg vs par**: the mean of every player's vs par in the period, to one decimal ("+5.3", "−0.4", "0.0"; a real minus, no signed zero); "–" when nobody played. **aces**: holes in one in the period. Counts from 10 000 show as "12.3k" ("12k" when whole), below with a comma ("1,284"). The labels follow the count: "1 round", "1 ace".
- **Periods**: Today is since local midnight; Week and Month are the last 7 and 30 days, today included.
- **The rail**: every player's round in the period, by vs par. Same score: your group first, then the earlier round, then player order. Tied players share a place (1, 1, 3) and each shows the number; every player placed 1st wears the crown (owner, 2026-12-15). Shown: the best five of everyone else, then your group's rows at their places; a dashed stretch stands for the players skipped between shown rows, and a tail stretch for everyone after the last. Opening a stretch (`opened`: the `from` of each stretch tapped) shows the next 10 players from its top; what is left of it stays a stretch below them, and your group keeps its places. " (you)" follows this phone's ball in your group, after the name and never cut off with it. A place is never shortened ("1,284", not "1.3k").
- A round's vs par on the rail: "−2", "0", "+4" (the board's "0", where the round's own screens say "E").

`stats-view.ts` turns that into what the screen draws: the three cells (value, formatter, label, VoiceOver words: "4 rounds", "6.7 strokes over par on average", "No average score yet"), each row's place mark (a number, or your group's pill), the ball's light colour and initial, which rows an opened stretch just showed, and the words for VoiceOver ("Place 7, Mees (you), 6 strokes over par, your group"; "Place 1, tied, …"; "12,338 more players", never "12.3k", with the hint "Shows the next 10"). Words are in `stats-copy.ts` until the screen moves to the catalogue.

## Which course and period

- **Course** (`stats-course.ts`, `use-stats-course.ts`): only where the venue has several. The header's title is the course shown ("Fern ⌄", the header type with the app's title chevron, as the round's "Hole N ⌄"); it and the venue's mark top left open the course picker (`CoursePicker`, OPEN: Stats course picker; the chevron turns over while it is open). VoiceOver: the title is a button "Course: Fern. Change course". Picking a course closes the picker and the title glides to the new name (down the list from below, up from above). Where the venue has one course the title is "Course stats", plain, not a button. Opens on the course the ground shows (the round's, else the phone's pick, which follows the tee: so after a round, the course it ended on), else the venue's first. A course picked on Stats is kept for the visit (in memory, gone when the app closes) as long as the ground stays on the course it was picked over; once a round moves the ground to another course, Stats follows it again. Picking a course on Stats never changes the phone's pick or the ground's colours.
- **Period**: opens on Today, or on the first longer period with a round in it (Week, then Month), so the page never opens on an empty rail when there is history. Kept while the page is open, across course switches.

## Layout

- Ground and header like Order: header 44 high at 54, 24 at the sides; the venue's mark left, the title (header type, 18/22: "Course stats", or the course shown with a chevron), Help right (OPEN: Stats header buttons). The header scrolls away with the content (by the scroll, up to 160) and fades under the status bar.
- **Course picker** (PAR only; OPEN: Stats course picker): for now the app's `Sheet` with a caps title "Course", one `ChoiceRow` per course (a flag, the name, "18 holes · par 50", a tick on the one shown) and Cancel.
- Content from 150 (52 under the header), 24 at the sides, ending 32 above the nav; over the shared fade mask (`EdgeFade`: in over the top 54, out from 32 above the nav to 42 into it), so scrolled to the end the rail's last row sits clear of the fade, and a page that fits does not scroll.
- **The numbers**: three equal columns 16 wider than the content each side, on one baseline. Values in the display face, 700, tabular: 29 (−1 tracking) at the sides, 42 (−1.5) in the middle. A value wider than its third (less 16 between numbers) shrinks to fit, measured on its final value so the size holds while it counts, scaled about its baseline so the three stay on one line ("+28.0", "12.3k", "1,238"). Labels 10 under them, 17/22, −0.4, 90% white: "rounds", "avg vs par", "aces".
- **Period switch**, 32 under: the shared `SegmentedTabs` (Order's look): 56 high, radius 22, 16% black, 6 padding; TODAY / WEEK / MONTH in caps 12; a white thumb, radius 16, 44 high, shadow 0 2 8 12% black, with an ink copy of the labels clipped to it.
- **Rank rail**, 20 under: a card, radius 20, 16% black, 6 padding, rows 4 apart.
  - Rows 60 high, radius 12, padding 6 left and 14 right, 12 between parts: a rail column at least 30 wide (a 2 px line at 24% white above and below the place, none above the first row, none below a last row; it reaches into the gaps between rows), the place (13/16, 500, 60% white, tabular; 4 clear of the line), the 32 avatar (`BallDot`: the ball's light colour, 2 px white ring, the initial centred in ink), the gold crown on place 1 (16 × 12 at 8, −15; edge 3.5 in the crown's own units), the name (16/22, 500, one line), the round's vs par right (display 500 16/20, tabular).
  - Tie: the same number on every tied row.
  - Your group: the place in a pill of the ball's light colour (min 28 wide, 22 high, 6 padding, ink 600, centred from the font's metrics), tied or not. A place is measured at its real width (in a stage wider than the column, Dynamic Type included), so it is never cut short: a wide pill ("1,284") may reach 6 past the rail column each side; wider still ("12,347"), or a place number wider than the column, the column grows to it for every row, so the rail stays aligned.
  - Long names end in "…"; the score and " (you)" never shrink. Dynamic Type grows the rail's words, the labels and the course names to 130% at most (the rows have a fixed height); the numbers, the period tabs and the pill do not scale.
  - Stretch: 48 high (40 at the tail, fading out downwards), a dashed 2 px line at 28% white in the rail column (4 on, 4 off), two bars 6 high (72% wide at 8% white, 48% at 6%), "+N" right (13/16, 60%) with a 12 chevron down 4 after it. A button: a tap shows the next 10 players in its place.
  - Nobody finished a round in the period: one row, "No rounds finished yet today." (this week / this month), not designed.
- Nav: Order · centre · Stats (lit). The centre is Join's ring, the flag's, or the round's with its number and the progress ring, and leads back; the rings and the glyph dim. The nav is the same Ring nav on every screen (72 tall, three equal columns).

## Motion

- Arrival and leaving: the app's glide (content in from 24 to the right in 260 ms; out 12 in 140 ms). The header buttons and nav hold still, the title glides half as far.
- **Numbers** count up from 0 when the page opens: 900 ms from 80 ms, ease-out quart (`1 − (1 − u)⁴`), so they land with the glide. A period change counts from the shown value to the new one in 450 ms; a change mid-count starts from where it is. Counted on the JS thread (a frame callback, a render only when the text changes), as the text itself changes.
- **Thumb** slides 300 ms on the out curve, the ink labels with it.
- **Course** change: the picker closes, the title glides to the new course (the header's title swap); the numbers count from the shown values to the course's in 450 ms, as for a period.
- **Opening a stretch**: the rows it shows grow from 0 to their 60 (and their gap with them) while fading in, 320 ms on the out curve, pushing the rows below down; the page grows with them. Under Reduce Motion they fade in at full height.
- **Rail** settles on a period or course change: opacity 0.3 → 1 and 6 px up to its place, 260 ms on the out curve. Nothing on the first show.
- **Reduce Motion**: the numbers show their values at once, the thumb jumps, the rail does not settle, opened rows fade; the glide is opacity only.
- **Haptics**: a `tick` when the thumb lands on a new period (300 ms after the tap; at once under Reduce Motion; a second pick before it lands replaces it), and one at the pick of a new course. Picking the period or course already shown does nothing. None on open, the picker opening, a stretch opening, nav or scroll.

## Differences from the board

- Header: the board has Help left and Profile right. The app has no Profile (DECISIONS) and Help sits right on every screen, so: the venue's mark left (as on Join and Return balls), Help right (OPEN: Stats header buttons).
- No Hole stats and no 18-hole strip: there is no hole being played to show (owner, 14 Dec), before the round starts either. At a venue with several courses the title switches course instead (owner, 15 Dec).
- The labels' Lexend 300 is drawn at 400 (the app loads 400–700).
- The rail's dash pattern (4 on, 4 off) is ours; the board draws a CSS dashed border.
- The empty period line, the "–" average, the course picker, the openable stretches and the opening period are ours (not on the board). Ties show their number on every row and every 1st place wears a crown (owner, 15 Dec; the board shows a dot for a tie).
- The data is generated, not the venue's (OPEN: Stats data).
