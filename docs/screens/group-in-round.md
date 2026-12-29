# Your group during the round (plan step 4.8)

A page over the round's screen, opened from its group button (top left): the onboarding Your
group with a close ×, rename only. The walkthrough builds it as a page that "glides in like a push
forward and glides back out on close; the round stays underneath" (`openGroup` / `closeGroup`,
`ovGlide`). It is not a sheet. It is its own route (`/group`), pushed over `/round` with the app's
Glide, so the round screen stays mounted and keeps up with the game underneath.

Sources: All screens › `YourGroup-Round` ("Your group during a round (C) · the Your group page with
a close X · opens from the group button top left · ? : adding a…"); App walkthrough › `Scr_grp`
(its markup under `data-grp`, `players()`, `renderVals()`, `onKey`) and `makeGrp`, `openGroup`,
`closeGroup`, `ovGlide`, `glide`. The board says it is a self-contained copy of `Scr_grp`, and it
is: the two agree. Numbers are artboard points (390 × 844) unless they say otherwise. Where this
differs from the walkthrough, see "Differences".

## Where every value comes from

The page counts nothing. The rows are `groupRows(round.balls, game.players, claimedBall)`
(`src/components/group/group-rows.ts`, the same rows as the onboarding Your group). What is
typed stays on this phone until the field is left, then goes out through the round service
(`nameBall` → `playerNamed`) and comes back as the player's name, so every phone, the round's
list, Scores and the dial's initials show it from the game.

| On screen | From |
|---|---|
| Rows and their order | `groupRows`: this phone's ball first (`claimedBall`), then the others in `round.balls` order |
| Your row: a field, tag "You" | the row with `kind: 'you'` |
| A friend's row: locked, "Joined" | `players[].claimed` by another phone, `named` true |
| A friend's row: "Joining" | claimed by another phone, no name typed yet (`joinedTag`) |
| An open seat: a field | nobody has claimed the ball |
| A field's text | what is being typed, else the player's name if `named`, else empty (`fieldValue`) |
| A field's placeholder | the ball's colour (`round.balls[].colorName`), which is the name while none is typed |
| The seat ball | the ball's print colour (`colorsOf(colorName).print`); 45% while its field is empty |
| What leaving a field sends | `commitName(typed, ball, rows, ROUND_NAMING)` (below) |

**Naming during the round** (`ROUND_NAMING`, the walkthrough's `onBlur`):

- your own row and every open seat are fields; a friend's row is theirs (GLOSSARY › Names);
- leaving a field sends its trimmed name if it changed;
- a field left empty sends an empty name, so the player goes back to their ball's colour name,
  the same as an emptied open seat before the round (owner, 18 Dec);
- two players may have the same name (DECISIONS › Same names): no "Taken";
- Return jumps to the next field below that is still empty, else puts the keyboard away.

## Layout

Same grid as the onboarding Your group (they share `GroupList`), measured from the header and
the primary button:

- **Header** (`ScreenHeader`, 7 under the safe area): × left (`RoundIconButton`, the `dismiss`
  icon: × at 2.2, label "Back to the round"), "Your group" (18/22), ? right (the `question`
  icon: a bare question mark at 2.2, label "Adding or removing a player").
- **Heading** 32 under the header (artboard y 130): "Who’s playing?" (display 700 32/36, −0.5),
  12 under it "Tap a name to change it." (Lexend 16/22, 85%, at most 300 wide). `TitleBlock`.
- **List** 28 under the heading, 24 in from each side, down to 16 above the button (artboard y
  722). Rows (`PlayerRow`) 64 tall, 8 apart, radius 20, padding 0 20 0 12, gap 14: the seat ball
  (40, its mark 21 across), then the name or field (Lexend 600 18/22), then the pen (18, 60%) while
  a field is empty and not being typed in, then the tag (Lexend 500 14/20, 85%; "You" on your own
  field, "Joined" / "Joining" on a friend's row). Fills: a friend's row and a field with a name
  in it white 10%; an empty field black 16%; the field being typed in black 24% with a 1.5 px
  white 60% inset ring (nothing of the light fill shows through). It holds still when
  all rows fit, and scrolls only when they do not (an iPhone SE with six).
- **Back to the round** (`PrimaryButton`, 56 tall) 24 in from each side, 16 above the safe area
  (artboard y 738).
- No bottom nav.

**The 13 mini** (35 shorter): everything keeps its distance from the header and the button, so
the list's band is 35 shorter. Six rows need 424 of it; the 13 mini leaves about 459, so nothing
scrolls (on the artboard 494).

**Bigger phones** keep the sizes and share the height beyond the 13 mini's (`roomY`): a quarter
goes over the title, a quarter between the line and the list, half stays over the button
(`GROUP_LAYOUT.room`, `useGroupRoom`). Your group before the round (Pick your ball) does the same,
and its Pick your ball title and seats move down with the title's quarter.

**The help sheet** (`HelpSheet`): the shared floating card (10 from the edges, radius 36, padding
28 20 20, the venue's sheet gradient). YOUR GROUP (the caps label every help sheet has, display
700 14/18), then "Adding or removing a player? Ask at the front desk. They add players to your
round or take them out." and "Here you can change your own name and the names you added."
(Lexend 16/22, 85%, at most 300 wide, a last word kept off a line of its own;
`SheetLine`); no separate title (owner, 7 Dec), 24 under that Got it
(`PrimaryButton`).

## States

### 1. Opening from Round not started

The group button is there before the round starts. A tap glides the page in (Motion). Coming
back, Round not started is as it was: the instruction sheet does not come up again if it was put
away (the header's ? is there for it); if it had not come up yet, it comes up 420 ms after the round
screen is back.

### 2. Opening from In round

The same. The round goes on underneath: turns pass, balls roll and the list updates while the
page is up, so the round is right the moment it glides back.

### 3. Opening from Scores

The group button is on Scores too (Scores only swaps the title and the card). The page opens the
same way and closes back to Scores.

### 4. Fix a score

Fix a score puts its × (close without saving) in the group button's place, so the page cannot be
opened while a score is being fixed.

### 5. Who has a phone, open seats, naming mid-round

- Your row: a field holding your name, "You" at its end. Rename yourself any time.
- A friend who joined on their own phone: locked, their name and "Joined" ("Joining" while their
  phone has the ball but they are still on Your name).
- An open seat: a field. Empty, it shows the colour (the player's name meanwhile), the pen, and
  its ball at 45%; with a name in it, it looks like a joined row (light fill, ball at full).
- Typing: the row darkens with the thin ring (switched on the UI thread, nothing re-renders).
  Leaving the field (Return, another field, the keyboard going away, ×, Back to the round, ?)
  sends the name; the round's list, Scores and the dial pick it up from the game.
- What a name may be is one rule for every page (`src/domain/player-name.ts`): letters of any
  script, digits, spaces, hyphens, apostrophes and full stops, at most 12 characters; anything
  else does not appear. A name with fewer than 2 letters (1 is enough in Chinese, Japanese or
  Korean) goes back to the old one on leaving the field. On the onboarding Your group it stays in
  its field instead, Join the round is dimmed, and tapping it says "Use at least 2 letters." in a
  toast.
- A name that does not go through: a toast ("Couldn't reach the round. Check your connection and
  try again."). × and Back to the round then stay on the page.

### 6. A phone joining live while it is open

A simulated (later a real) phone claims an open seat: that row turns locked in place (same row,
no remount): the field goes, the name and tag come in from 4 below (450 ms), the ball comes up to
full (300 ms). Anything typed in that seat is dropped (the seat is theirs now). A phone letting go
of its ball (`playerReleased`) turns its row back into an open seat.
A soft haptic plays as the row lands (as on Your group; DECISIONS, Haptics).

### 7. The turn passing, a hole in one, the round ending, while it is open

- **The turn passing**: nothing on the page changes (it shows no turn).
- **A hole in one**: the moment is missed, as on Scores (GLOSSARY › Hole in one): it plays on the
  way back to the hole if it is still the round's latest and its hole is still being played.
- **The round ending**: the page stays. Results waits until the page is closed, then comes 900 ms
  after the round screen is back (as with Fix a score open), so a name being typed is not lost.

### 8. The keyboard

As the onboarding Your group: the list moves up just enough that the row being typed in sits 6
above the keyboard, worked out on the UI thread each frame from the keyboard's height, so it
follows the keyboard exactly, up and down. Nothing else moves: the header and the button keep
their places (the keyboard covers the button). What goes up past the header is cut off there,
and the heading fades as it goes. Moving to another field with the keyboard up eases over 250 ms.

### 9. Closing

×, Back to the round and a swipe from the left edge (native) do the same: what is still being typed is sent first, the keyboard goes,
and the page glides back to the round (Motion). A tap on ? puts the keyboard away (sending the
name) and brings up the help sheet; Got it or a tap on the scrim puts it away.

### 10. Reduce Motion

The Glide is opacity only (out 120, in 180 from 60). The sheet fades (200 ms). A friend's
arrival shows at once.

## Motion

The app's Glide, as every screen change (DECISIONS › the Glide; `useGlideScreen`):

Opening (forward):
- 0 ms: the router pushes the page; on its first frame the round's content (the dial, the list,
  the card on Scores, "Hole N") starts out, 12 to the left, 140 ms, and the page's content
  (heading, list, button) comes in from 24 on the right, 260 ms, `cubic-bezier(.23,1,.32,1)`;
  the titles go half as far. The two overlap, so no frame shows the ground alone.
- The stack cross-fades the two screens for those 260 ms: the header circles are the same on
  both, so only their icons change (group → ×, pen or nothing → ?), and the round's nav fades
  away with its screen. The ground is the same gradient on both and the stack's backdrop, so it
  never dims.

Closing (back): mirrored. The page's content goes 12 to the right (140 ms), the round's comes in
from 24 on the left (260 ms), the stack fades the page away over the round.

The help sheet: the shared `Sheet` (rises from its height + 60 over 500 ms, down in 340 ms, the
sheet curve; scrim in 400, out 340 ms ease-out).

## Reaching each state (dev panel)

- From Round not started: Dev panel › Round › 2–6 › Join a new simulated round, through Pick your
  ball, Your name, Your group, Join the round; tap Got it, then the group button.
- From In round: as above, then Dev › Sensors › Ball on tee 1 (or Autoplay 1×); the group button.
- From Scores: tap "Hole N" or the ring, then the group button.
- A phone joining live: a round with open seats (Join a new simulated round leaves the others
  open), on Round not started: Dev › Autoplay 1× › Back, open Your group; simulated phones join
  3–10 s apart before the first tee. (The dev strip's Phone joins on the page also works,
  and the arrival plays in view.)
- Renaming yourself / an open seat, Return to the next empty seat, the keyboard: tap the fields.
- An emptied name: clear a field with a name and tap elsewhere; the colour name comes back.
- The turn passing and a hole in one while open: Autoplay 5× with the page open, or Dev › Hole in
  one · coupon › Hole in one, then Back to the page; close: the Hole in one moment plays as the
  hole comes back (none if the next hole has begun meanwhile).
- The round ending while open: Autoplay 20× near the end, open the page (or Dev › End: desk, then
  Back to the page); Results comes 900 ms after × or Back to the round.
- The help sheet: ?.
- Each venue: Dev panel › Venue. Reduce Motion: iOS Settings › Accessibility › Motion.

## Differences between the boards (built as the walkthrough)

The board and the walkthrough are one piece of code (`Scr_grp`), so they agree. Where this
differs from the walkthrough, and why:

- **No "Taken"**: the walkthrough rings a name another player has (orange) and puts it back on
  leaving. DECISIONS › Same names allows them, as on the onboarding Your group.
- **An emptied name**: the walkthrough keeps the old name when a field is left empty; here the
  player goes back to their ball's colour name, as before the round (owner, 18 Dec).
- **"Joining"**: a friend whose phone has the ball but no name yet says "Joining", as on the
  onboarding Your group (the walkthrough only has "Joined").
- **Header icons and the nav**: the walkthrough's overlay glide swaps the icons inside the same
  circle (old to .8 in 100 ms, new from .8 in 180 after 80) and fades the nav out in 120 ms. Here
  it is a pushed route with the stack's 260 ms cross-fade, exactly as every other screen change
  in the app (Join → Pick your ball, Round → Results), so the motion is the same everywhere.
- **Row fills**: the walkthrough eases fill and ring over 200 ms; here focus switches on the UI
  thread at once, as on the onboarding Your group and Your name.
- **The help sheet** uses the shared `Sheet` (500 / 340 ms on the sheet curve, scrim 400 / 340)
  instead of the walkthrough's own 360 ms slide and 280 ms scrim, so both of the app's sheets
  move the same; and it has no three dots above the title (the instruction sheet has
  none either, though every sheet can be pulled down to close; owner, 29 Dec). It has the caps label YOUR GROUP on top, as every help sheet in
  the app does.
- **The round ending while open**: the walkthrough's move to Results closes the page; here
  Results waits for the page to close (as for Fix a score), so a name being typed is not lost
  (owner, 18 Dec).

## Shared components

| Component | API | Notes |
|---|---|---|
| `GroupList` (`components/group/group-list.tsx`) | new: `round` (your row a field with "You", named fields light, the round's line, no entrance of its own) | rows are one `SeatRow` (always a `PlayerRow`), so a seat claimed live keeps its row and plays the arrival (also on the onboarding Your group) |
| `useGroupNames` | new: `rules` (`ROUND_NAMING`: your own row too) | |
| `group-rows.ts` (the field labels and Group in round's words now in the catalogue's `group` section) | new: `NamingRules`, `ONBOARDING_NAMING`, `ROUND_NAMING`, `isNameField`, `seatFieldLabel`, `GROUP_ROUND_COPY`; `commitName` and `nextEmptySeat` take the rules | pure, tested |
| `PlayerRow` | new: a field's `tag` (after the pen); a `filled` field hides its light fill while typed in | |
| `Sheet` | new: `SheetTitle size="large"` (display 700 24/30, at most 320), `SheetLine` (16/22, 85%, at most 300, 10 under) | Results' close warning |
| `Icon` | new: `dismiss` (× at 2.2), `question` (a bare ?) | |
| Text variants | new: `sheetHeading` (display 700 24/30) | |
| `RoundScreen` | new: `covered` (a page over it: a hole in one's moment is missed and plays on return if still due) | |
