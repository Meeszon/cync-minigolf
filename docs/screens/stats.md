# Stats

Course stats: every round finished at the venue today, this week or this month. Built from the board `Stats-Course-Rail` (All screens copy: `Stats-Hole`, view Course) as transcribed in the design brief of 10 Dec (section C), with the walkthrough's Stats code for the rules the brief leaves out (the place format, the crown on ties). Sizes are the artboard's (390 × 844, CYNC); colours and type come from the venue's theme.

## Getting there

- The Stats tab in Join's nav, after the round in Return balls' nav, and on Round not started (owner, 15 Dec: the right tab is Stats until the round starts). Once the round has started the nav's right tab is Scores.
- Only when the venue has Stats (`features.stats`); otherwise the tab is not there and nothing opens it.
- A route (`/stats`) that glides in from the right, where Stats sits in the nav, like the app's other pages (`glideStackOptions`); the screen under it glides out to the left. The nav keeps the look and place of the screen it came from with Stats lit, and holds still while the content glides: Join's ring (+), the ring with the flag after the round, or the round's with the hole number before it starts (`pageCentre`). The centre leads back (the glide reversed); over the round, to the hole. Stats stays lit if the round starts meanwhile.
- Order opens over Stats from the nav, as over any screen (`useOrderCover`).
- From Order's Stats tab: Order closes and the screen under it opens Stats, Stats gliding in as Order goes (2026-12-15). Over Stats itself the tab just closes Order.
- The round under Stats goes on: it is covered as under Your group. Return balls under Stats: if the desk takes the balls back meanwhile, Return balls waits until Stats is gone, then goes on to Join (it does that for any cover).

## Where every value comes from

There is no backend (OPEN: Stats data). Two sources, in `src/stats/`:

- **The venue's history** (`fake-stats-service.ts`, behind `StatsService`): finished rounds generated per day for the last 30 days, seeded by venue and date, so a relaunch shows the same numbers and today only gains rounds as the day goes on (rounds end between 11:00 and 22:30; only those before now count). 7–14 rounds a weekday, 14–22 a weekend day; 2–6 players (mostly 3–4), each with a different ball colour and a name; vs par from a bell curve round +5.5 (spread 4, between −9 and +28); holes in one 13% one, 2% two per player. A month comes to about 400 rounds and 1,300 players, like the board's demo (1,284).
- **This phone's rounds** (`phone-rounds.ts`, `stats-store.ts`): when a round this phone is in ends (every ball has finished the last hole), it is kept on the phone (AsyncStorage `stats.phoneRounds`, a month, every venue): each ball's name, colour, vs par and holes in one from the game state, and which ball is this phone's. A score fixed after the end updates it. The round store forgets the round when the phone leaves it (Return balls → Join), so this is what keeps it for Join's Stats. It is recorded from `round/app-round.ts` (`followFinishedRounds`), whatever screen shows.
- **Your group** is this phone's last finished round at this venue, when it is in the period. Its earlier rounds count like anyone's.

`courseStats(history, period, { now, yourGroup })` (`course-stats.ts`) works out:

- **Rounds**: finished rounds in the period. **avg vs par**: the mean of every player's vs par in the period, to one decimal ("+5.3", "−0.4", "0.0"; a real minus, no signed zero). **aces**: holes in one in the period. Counts from 10 000 show as "12.3k" ("12k" when whole), below with a comma ("1,284").
- **Periods**: Today is since local midnight; Week and Month are the last 7 and 30 days, today included.
- **The rail**: every player's round in the period, by vs par. Same score: your group first, then the earlier round, then player order. Tied players share a place (1, 1, 3). Shown: the best five of everyone else, then your group's rows at their places; a dashed stretch stands for the players skipped between shown rows, and a tail stretch for everyone after the last. A row with the same place as the row right above shows a dot instead of the number; the crown sits on the first place-1 row only. " (you)" follows this phone's ball in your group.
- A round's vs par on the rail: "−2", "0", "+4" (the board's "0", where the round's own screens say "E").

`stats-view.ts` turns that into what the screen draws: the three cells (value, formatter, label, VoiceOver words), each row's place mark (number, tie dot, pill or node), the ball's light colour and initial, and the words for VoiceOver ("Place 7, Mees (you), 6 over par, your group"; "12 more players").

## Layout

- Ground and header like Order: header 44 high at 54, 24 at the sides; the venue's mark left, "Course stats" (header type, 18/22), Help right (OPEN: Stats header buttons). The title is not a switch. The header scrolls away with the content (by the scroll, up to 160) and fades under the status bar.
- Content from 150 (52 under the header), 24 at the sides, 220 above the bottom (114 above the nav); over the shared fade mask (`EdgeFade`: in over the top 54, out from 280 to 64 above the bottom).
- **The numbers**: three equal columns 16 wider than the content each side, on one baseline. Values in the display face, 700, tabular: 29 (−1 tracking) at the sides, 42 (−1.5) in the middle. Labels 10 under them, 17/22, −0.4, 90% white: "rounds", "avg vs par", "aces".
- **Period switch**, 32 under: the shared `SegmentedTabs` (Order's look): 56 high, radius 22, 16% black, 6 padding; TODAY / WEEK / MONTH in caps 12; a white thumb, radius 16, 44 high, shadow 0 2 8 12% black, with an ink copy of the labels clipped to it.
- **Rank rail**, 20 under: a card, radius 20, 16% black, 6 padding, rows 4 apart.
  - Rows 60 high, radius 12, padding 6 left and 14 right, 12 between parts: a 30-wide rail column (a 2 px line at 24% white above and below the place, none above the first row, none below a last row; it reaches into the gaps between rows), the place (13/16, 500, 60% white, tabular; 4 clear of the line), the 32 avatar (`BallDot`: the ball's light colour, 2 px white ring, the initial centred in ink), the gold crown on place 1 (16 × 12 at 8, −15; edge 3.5 in the crown's own units), the name (16/22, 500, one line), the round's vs par right (display 500 16/20, tabular).
  - Tie: an 8 dot at 40% white on the line instead of the number.
  - Your group: the place in a pill of the ball's light colour (min 28 wide, 22 high, 6 padding, ink 600, centred from the font's metrics); tied, a 14 node of their colour with a 2 px white ring.
  - Stretch: 48 high (40 at the tail, fading out downwards), a dashed 2 px line at 28% white in the rail column (4 on, 4 off), two bars 6 high (72% wide at 8% white, 48% at 6%), "+N" right (13/16, 60%).
  - Nobody finished a round in the period: one row, "No rounds finished yet today." (this week / this month), not designed.
- Nav: Order · centre · Stats (lit). The centre is Join's ring, the flag's, or the round's with its number and the progress ring, and leads back; the rings and the glyph dim. The nav is the same Ring nav on every screen (72 tall, three equal columns).

## Motion

- Arrival and leaving: the app's glide (content in from 24 to the right in 260 ms; out 12 in 140 ms). The header buttons and nav hold still, the title glides half as far.
- **Numbers** count up from 0 when the page opens: 900 ms from 80 ms, ease-out quart (`1 − (1 − u)⁴`), so they land with the glide. A period change counts from the shown value to the new one in 450 ms; a change mid-count starts from where it is. Counted on the JS thread (a frame callback, a render only when the text changes), as the text itself changes.
- **Thumb** slides 300 ms on the out curve, the ink labels with it.
- **Rail** settles on a period change: opacity 0.3 → 1 and 6 px up to its place, 260 ms on the out curve. Nothing on the first show.
- **Reduce Motion**: the numbers show their values at once, the thumb jumps, the rail does not settle; the glide is opacity only.
- **Haptics**: a `tick` when the thumb lands on a new period (300 ms after the tap; at once under Reduce Motion). Picking the period already shown does nothing. None on open, nav or scroll.

## Differences from the board

- Header: the board has Help left and Profile right. The app has no Profile (DECISIONS) and Help sits right on every screen, so: the venue's mark left (as on Join and Return balls), Help right (OPEN: Stats header buttons).
- No Hole stats and no 18-hole strip: there is no hole being played to show (owner, 14 Dec), before the round starts either. The title is plain, not a switch.
- The labels' Lexend 300 is drawn at 400 (the app loads 400–700).
- The rail's dash pattern (4 on, 4 off) is ours; the board draws a CSS dashed border.
- The empty period line is ours.
- The data is generated, not the venue's (OPEN: Stats data).
