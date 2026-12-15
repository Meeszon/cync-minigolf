# Return balls (plan step 4.12)

The last screen of a round (`/return-balls`). Results' Home (and its ×) glides on to it while the
group's balls are still out. It has no button: it waits for the front desk to check the balls in
(the round service's `roundEnded`), then the phone leaves the round and glides on to Join a round.

Sources: All screens › `ReturnBalls` (ReturnBalls.dc.html, "B2", chosen 23 Nov); App walkthrough ›
`Scr_ret` and its `push` (Results → Return balls → Join a round, both forward). Numbers are
artboard points (390 × 844).

## Where every value comes from

The screen counts nothing. `src/screens/return-balls/return-balls-view.ts` words it.

| On screen | From |
|---|---|
| The balls, in group order, and their print colours | `round.balls[].colorName` → `colorsOf().print` |
| "all four" / "both" in the line | `round.balls.length` |
| VoiceOver: "4 balls to hand in: Blue, Red, …" | `round.balls[].colorName` |
| The nav ring's label: "Your round, 18 of 18 holes played" | the most holes a ball has finished (`game.scores[].holes[].finish`), the course's holes |
| Leaving for Join a round | `game.ballsReturned` (new: `roundEnded` has come) |

## Layout

- **Header**: `ScreenHeader` "Return balls", the venue's mark (`VenueBadge`, not a button) on the
  left where the designs had Profile (DECISIONS: No Profile, no Save my round), Help (the small ?)
  on the right. Help opens the `HelpSheet`: RETURN BALLS, then
  "Bring every ball back to the front desk. They check them in." / "Once they have, your
  round is closed and this phone is ready for the next one." (OPEN: Help copy).
- **Content**: between the header's bottom and 16 over the nav, centred as one column, 28 between
  the balls and the title block.
- **Balls**: `FlatBall`s (the seat print, as on Pick your ball) in one row, 64 wide up to four, 54
  from five; each tucks under the one before it by 16% of its width, the first on top.
- **Title block**: `TitleBlock` with "Return your balls" (display 700, 30/36, −0.4) and the line
  (body 16/22, 85% white) 12 under it: "Don’t forget to bring all four back to the front desk
  before you leave."
- **Nav**: the Ring nav, as everywhere; the centre is the ring with the flag, the progress ring round it closed (DECISIONS ›
  The Ring nav), not a button. Order and Stats do nothing yet.

## Motion

- **In**: the app's Glide from Results (forward). The nav is outside the content's Glide (as on
  the round), so it comes in with the stack's cross-fade, as the walkthrough fades it in.
- **Out**: the Glide forward to Join a round as soon as the balls are in. The round is left once
  this screen has unmounted, so it never shows empty.
- The screen itself does not move. **Reduce Motion**: the Glide's own reduced fade.
- **Haptics** (DECISIONS, Haptics): a success as the desk takes the balls back while this screen shows.

## States

- Balls already in when Home is tapped (the desk ended the round first): Home skips this screen and
  goes straight to Join a round.
- Out of the round (left from the dev panel): back to Join a round.
- A relaunch while here comes back on Results (the round is still joined); Home brings this screen
  back (OPEN: Return balls after a relaunch).

## Differences

- The walkthrough's tap on the balls stands in for the desk; the app does not take it. The dev
  strip's "Balls returned" does it instead.
- Two balls: "bring both back" instead of the board's "bring all two back".

## Dev

Results' "Finished round" (dev strip), then Home. On this screen the strip has "Balls returned"
(the desk checks them in) and Results' round actions. Autoplay sends "balls returned" 30 to 90 s
(at 1×) after the last hole, so a whole autoplayed round ends on Join a round by itself.
