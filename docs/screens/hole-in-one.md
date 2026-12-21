# Hole in one (plan step 4.9)

Hole in one is not a screen of its own. It is a moment that plays over In round
(`/round`, the hole view) when a ball holes in one. The hole opens under the live ball, and the
ball looks down into it, looks back at you and drops in. Then one of two things happens:

- **A hole in one with its coupon.** Every hole in one earns a coupon. The screen dims and a free-drink ticket rises
  out of the hole, which shuts under it. "Hole in one!" bounces up over it. "Keep playing" drops
  the ticket into the Order tab; "Order your drink" opens Order with the ticket already in it. The
  turn passes.
- **One without the coupon** (the venue has the coupon off, or its coupon is already used; called a
  later one). "Hole in one!" bounces up in the venue's text colour where the ball was, with
  "Alex aced hole 7" under it. 2.2 s later it goes, and the turn passes.

Sources: the App walkthrough, `Scr_ns` (its markup at `data-hiottl`, the coupon, the buttons
and the nav, and `hioStart`, `hioFrame`, `hioText`, `hioCard`, `hioVals`, `hioLook`, `hioBack`,
`hioPutt`'s `cup('flat', band 0.6)`; the Ticket and Tint picks of 27 Nov). All screens has no Hole
in one board: its Order › Coupon boards are M2. The "Hole in one" ideas page is not the spec.
Numbers are artboard points (390 × 844) unless they say otherwise.

## Where every value comes from

The screen counts nothing. Every value comes from `gameState` (`src/domain`); the view is
`src/screens/round/hole-in-one/hole-in-one-view.ts` (pure, tested).

| On screen | From |
|---|---|
| That a hole in one happened | a new entry in `game.holesInOne` (ball and hole), seen once (`unseenHolesInOne`). A fix that takes one away and gives it back does not play it again. Those already there as the screen comes in (a relaunch) are never played. |
| Coupon or later | `momentKind`, by the hole in one's own coupon in `game.coupons`: the coupon plays while the venue has the coupon (`features.coupon`, with any dev override) and no phone has used that coupon. Anything else is a later one. |
| The ball, its colours | its seat in `round.balls`; `colorsOf(colorName)`: `print` (the logo colour: the ball and the ticket's stub), `fill` (lighter: the ripples). No text takes the player's colour. |
| The name, "<name> aced hole N" | `game.players` (the colour name if none), the hole in one's hole |
| The print on the ball | "1" (a hole in one is one stroke) |
| The Order tab's dot | `couponBadge`: the order store keeps a coupon (`coupon`, as on Join and Stats: this round's unused one, or one kept from an earlier round), and the venue has Order. Not while a coupon moment is playing or queued, until its ticket lands in the tab. |
| The turn while it plays | `holdTurn`. The screen shows the game with the turn held on the ball that holed, on that hole: its 1 on the ball, its row the live one, the hole number and the list as they were. It lets go when the moment passes the turn. Everything else goes on underneath (other balls' strokes, names, fixes). |

**Coupons in the domain.** `game.coupons` (`{ id, ball, hole, redeemed }`, in the order they
happened) gets one coupon per hole in one, with no cap. Each stays given, even when a fix later
takes its hole in one away (the drink is not taken back). Its `id` is lasting and the same on every
phone (the round's `id` and the holing's `seq`). A `couponRedeemed` event names the coupons it
uses. The round service sends one with `redeemCoupon(ids)`, all or none: turned down with
`noCoupon` if any is unknown, `alreadyRedeemed` if any was used. **Once** means once across every
phone in the round: the event goes into the round's log, so every phone sees the coupon used. In
the simulator the dev panel's "Redeem one (another phone)" uses the oldest waiting coupon as
another phone. Redeeming happens in Order's checkout.

## Layout

The moment is one full-screen layer over the round's screen, header and nav included
(`HoleInOneLayer`). It has a Skia canvas with the dim, the ball, its shadow, the cup and the
ripples, and React Native views above it for the ticket, the letters, the line and the buttons.
Positions that hang from the top are artboard minus 47 under the safe area. The buttons hang from
the bottom. On the 13 mini (35 shorter) the gap between the line and the buttons closes up.

**Both kinds**
- The ball: the live ball, exactly where the dial has it (the live spot, `geometry.spotY`).
- The cup: centred 0.87 radii (cos 30°) under the ball's centre, radius 1.8 ball radii, seen at
  the camera's tilt (half as tall as wide). It is the walkthrough's flat cup: a turf lip, a white
  band to 0.6 radii, then dark. The near rim's shadow falls on the white, there is a soft halo
  round the hole, and a thin dark lip runs along its near edge with a line of light under it
  (`cup-shader.ts`). Every edge in it (the rim, the lip lines, the band, the rim's shadow) fades
  over 1.5 screen pixels at whatever size it is drawn, as soft as the walkthrough's supersampled
  image; a 1 px edge read hard on the 3× screen.
- The ripples: two ellipses round the hole in `fill`.

**A later one**
- "Hole in one!": display 700 32/36, −0.5 tracking, in the venue's text colour, no shadow,
  centred. Its box's top is 50 above the ball's centre, the letters 12 into it.
- "Alex aced hole 7": Lexend 500 14/16, 85% white, 8 under the title.
- Nothing dims. The dial line and the label under the ball fade (below).

**The coupon** (top positions under the safe area; artboard values in brackets)
- The dim: the venue's dim (`momentDim`) at 80% over the whole screen. The ball, the cup and the
  ripples are drawn over it.
- The ticket: Order's Free drink card (`TicketFace`, order.md › Coupon ticket) grown for the
  moment: as wide as Order's (the screen less 24 a side, 342), 104 high, radius 24, white, with
  Order's `0 8 16 rgba(0,0,0,0.18)` shadow. It is centred on the ball's x, 283 (330) from the top.
  Its stub is 76 wide in the ball's `print`, with a half-round notch (10) top and bottom and a tear
  line between them on the seam: holes (radius 3) punched through the paper, 14 apart, centred, as
  clear of each notch as of each other (`tearHoles`); Order's ticket does the same (radius 2.5, 12
  apart). Owner, 14 Dec: the dots go where you'd rip, fewer and bigger. The shadow has the notches
  and holes too (SVG layers that fall off as the blur does, `TicketPaper`), so through them you
  see the shaded ground, not a flat shadow. A 40 white cup centred on the stub. 18 right of the
  stub, two lines centred: "Free drink" (display 700 26/30, `ticketColors.ink`), 4 under it "Any
  drink, on the house" (Lexend 13/18, `ticketColors.muted`). A 28 dashed circle (`ticketDash`), 16
  from the right, centred; the words stop 12 short of it. Owner, 15 Dec: the Hero pick from the prototypes.
- The colours per venue (owner, 18 Dec; `theme/moment-colors.ts`, following the course's ground
  where the venue has courses): the dim is the ground's darkest tone, the dashed circle the venue's
  `ink` taken 58% toward white. CYNC keeps the walkthrough's (`#07160C`, i.e. `rgb(7,22,12)`;
  `#9AA59E`) in its config.
- The ticket's words are one soft near-black on every venue and course (owner, 21 Dec;
  `ticketColors` in `components/ticket/ticket-layout.ts`): the name `#1F2124`, the line `#64686D`.
- "Hole in one!": white, no shadow, its box 123 (170) from the top, the letters 12 into it.
- The line: "Order it now, or save it for later in the Order tab." (two even lines on the mini, owner 21 Dec) Lexend 15/21, 85% white,
  centred, 405 (452) from the top, 40 in from each side.
- "Order your drink": the primary button (`PrimaryButton`, 60 tall), 24 in from each side, 12
  above "Keep playing".
- "Keep playing": `TextButton` (white 18/22, 48 tall), its bottom 16 above the safe area (the
  artboard's 746 + 48).
- The list dims to 30%. The nav goes down 48 and fades.
- The Order tab's dot: 8, full white, its centre 14 up and 14 right of the icon's (`BottomNav` `orderBadge`).

## States

### 1. A hole in one with its coupon

The coupon kind plays as described above. The buttons take a tap once the ticket has landed.
Either one passes the turn. "Keep playing" drops the ticket into the Order tab (whose dot pops).
"Order your drink" opens Order on Drinks at once, with the ticket already resting under its title:
no flight to the tab, no landing in Order (owner, 15 Dec). The prize is always the free drink (OPEN: Coupon prize).
The header's pen still takes a tap over the coupon: it does what "Keep playing" does (owner, 8 Dec),
and Fix a score does not open. Before the ticket has landed, a tap on it does nothing.

### 2. A later one

"Hole in one!" in the venue's text colour. There is no takeover and nothing to tap. The turn passes
2.2 s after the letters land.

### 3. The coupon feature off

With the venue's coupon off (`features.coupon`, or the dev panel's "Coupon feature off"), every
hole in one plays as a later one: the title in the venue's text colour, no ticket, no dot. The
domain still records `game.coupons`, so switching the feature back on mid-round shows the dot.

### 4. Two in quick succession

The moments queue (`moments` in `hole-in-one-view.ts`) and play one at a time. While the first
plays, the second ball's hole in one is already in the game. The screen holds the turn on the
first ball. As the first passes the turn, the hold moves to the second ball, which rolls onto the
tee as the live ball with its 1 on it. Its moment starts once the first is over and the dial has
the second ball still. Each plays its own coupon.

### 5. On the last hole, or as the round ends

`holdTurn` keeps the round on screen: the status shows as playing, the hole stays, and the ball
is live. The moment plays out in full. Results waits for it (`onMomentChange`, as with Fix a score
open) and comes 900 ms after it is over. A hole in one that finishes a hole (not the round) keeps
that hole on screen until the moment passes the turn; then the next hole comes in as usual. At
the round's end the ball is not given back on the tee.

### 6. One arriving while Scores, Fix a score or Your group is open: played on coming back

A moment plays only on the hole view, and only while the round is live and the app is in front.
A hole in one that comes in on Scores (GLOSSARY: there the solid white tile shows it), with Fix a
score open, under a page over the round (Your group, Order), before the first ball has landed, or
with the app in the background is **missed** (owner, 18 Dec). It plays once the guest is back on
the hole view, if it is still the round's latest hole in one and its hole is still being played:
the current hole, or the hole it finished while no ball is on the next tee and nobody has played
it yet (`missedPlays`). Only the latest missed one is kept, so at most one plays, once; the others
are seen. A moment queued but not started when a page covers the round counts as missed too.
While a missed one may still play, the turn is held on it (`holdTurn`), so on coming back the
dial does not roll back to it (with Fix a score open the dial shows it held). Its kind is decided
as it plays (a coupon redeemed meanwhile plays a later one). The dot shows meanwhile. VoiceOver hears it in the row as usual: "hole in one, 1 stroke this hole".

Not after a reconnect: holes in one in the "Back online" catch-up (`useCatchingUp`), or in the
rest of the round at once (`finishedAtOnce`), are seen and never played, and the catch-up drops a
missed one.

### 7. Redeeming the coupon

Redeeming happens in Order's checkout. Here, the dot goes as soon as any phone has used the
last waiting coupon (the `couponRedeemed` event). If a hole in one's coupon was already used when
it comes in (possible only with a slow connection), it plays as a later one. Once across phones:
see "Coupons in the domain".

### 8. Reduce Motion

Nothing moves, scales or spins; what changes fades (200 ms). The ball fades out where it is
(no hole, no drop, no ripples), and the dim, the ticket, the title, the line and the buttons fade
in place. A later one is held 2.2 s as usual. After a tap, everything fades out in 200 ms and the
turn passes. The nav and the label only fade.

## Motion

One clock on the UI thread (`useFrameCallback` in `use-moment-clock.ts`, a frame's step capped at 50 ms) drives every part.
The plan says where each part is at time t (`moment-plan.ts` and `moment-overlay.ts`, pure worklets, tested).
React renders only as the moment starts and at each step it reports: coupon, wait, back, passed,
dropped, ended. Times in seconds from the hole starting to open.

**The handoff (no jump).** When a moment is due, the dial is asked to lend the ball
(`BallDial.lend`). It answers once that ball is still: not rolling, not tumbling, and no print
waiting. On the layer's first frame its ball copies the dial's pose exactly. From 0.08 s (a few frames, so
the layer's fresh canvas has drawn; each moment gets a new canvas) the dial hides its own ball and shadow (the pose's opacity), and the layer shows the same
shadow. Both happen in one UI frame, so no frame is empty and none shows the ball twice with
two shadows. The layer's shadow is the dial's (same size, blur and strength, never stronger); it
fades as the rim shows and is gone with the ball. The dial's own shadow comes back only with its
ball, when the moment gives it back.

**The hold starts at once.** The turn is held in the very render the hole in one arrives in
(`firstUnseen`), so the dial never starts rolling the balls on and back.

**The drop (both kinds; the walkthrough's `hioFrame`).**
- 0.06–0.30: the hole pops open under the ball with a little overshoot (back-out 0.7). The
  ball's shadow goes as the rim shows.
- 0.30–1.04: the ball hangs on the lip. It looks down into the hole (0.6 rad), then back up at
  you (−0.75).
- 1.04: it lets go and falls (110 radii/s²).
- 1.29: it is in. The first ripple goes out from the hole's own size: 110 wider over 0.55 s, out-
  cubic, fading, its line from 4.4 to 1.
- 1.385 (`closeAt`): the hole starts to close.
- From 0: the label under the ball fades out (220 ms ease-out) and drops 6 (360 ms on `out`).
  The dial line fades out as the hole opens: 240 ms ease-out from 60 ms, out by 0.30
  (`motion.holeInOne.dialDelay`, `dialOut`; the lines' own opacity, on the UI thread). Both stay
  out until the turn passes.

**A later one**
- 1.385–1.625: the hole shuts (ease-in cubic). The second ripple, a 40 × 20 puff, goes out at
  1.605 over 0.45 s.
- 1.485: the letters bounce up from the hole's middle (20 under it). Each takes 0.5 s on the pop
  curve, 35 ms after the one before, from 30% of its size and turned −14°.
- 1.985: "Alex aced hole 7" comes in over 0.3 s, up from 8.
- 3.685: everything goes. The letters rise 14 more and fade over 0.22 s, 12 ms apart, and the
  line goes with them.
- 3.905: the turn passes.

**The coupon**
- 1.385: the dim comes in over 0.35 s (ease-in-out cubic).
- 1.485: the ticket rises from 82 under the hole's middle to 10 above the ball's spot (0.5 s,
  back-out 0.5), at 80% of its size. Until the hole has shut under it, only the part above the
  hole's middle, or inside the hole, shows (clipped by plain views, not a MaskedView: see DECISIONS). At the same moment the list dims to 30%
  (300 ms ease-out), and the nav goes down 48 (420 ms on `out`) and fades (240 ms ease-out).
- 2.005–2.225: the hole shuts under the ticket. The puff ripple goes out at 2.225. The mask lets
  go.
- 2.085–2.505: the ticket settles onto its spot (0.42 s, `cubic-bezier(.3,0,.2,1.12)`), growing
  to full size.
- 2.245: "Hole in one!" bounces up from 36 below, as above.
- 2.505 (`waitAt`): the ticket has landed. A sheen (60 wide, leaning 20°) crosses its right part
  once, from 80 left of it until clear of its right edge (0.7 s on `move`).
  The line comes in over 0.22 s, up from 10. "Order your drink" follows at +60 ms and "Keep
  playing" at +120 ms (opacity 240 ms ease-out, up from 14 over 360 ms on `out`). They now take a
  tap.
- A tap, at time b:
  - The buttons and the line go the same way they came. The letters rise and fade.
  - The dim lifts over 0.6 s from b + 0.05.
  - Keep playing: the ticket drops into the Order tab over 0.7 s (ease-in-out cubic): across on
    f, down on f², shrinking to 9%, fading over its last 15%. The list and the nav come back.
  - Order your drink: Order comes in at once over the moment (its layer fades in over 260 ms, its
    content glides in from the left, the round's glides out), Drinks showing and the ticket at rest
    in its place. The ticket fades where it is over 0.22 s, with the letters; the round's nav stays
    away (Order's own fades in over it) and is put back at once under Order.
  - b + 0.5: the turn passes.
  - b + 0.7: Keep playing's ticket is in, and the dot pops in (320 ms on the pop curve).

**How the round resumes (the pass).** At the pass the hold lets go. The view shows the game as
it is, and the dial runs its normal plan: every ball rolls one place on (760 ms on `move`), the
next player's ball rolls onto the tee, and the hidden ball rolls away out of sight. The label
comes back with the next name (in from 4 below, 240 ms on, as on any turn), and the dial line
fades back (300 ms ease-out from the pass, `dialBack`; Reduce Motion 200 ms). The list's highlight glides to the next player. With the next ball awaited (as usual), the tee and the dial's gap come in on the turn's beat, with the name (240 ms on, 360 ms CSS ease-out), so the line is nearly back before its gap opens round the tee (in-round.md › 6b). 0.86 s after the pass the moment is
over and the dial has its ball back. If that ball is still on the tee (it has the next turn too),
it fades back in over 0.3 s instead of popping up, and the label comes in again.

Touches stop at the layer from the start until the turn passes; the coupon's buttons take them
once the ticket has landed. VoiceOver hears "Hole in one! Alex aced hole 7" (for the coupon,
"… A free drink, on the house."). While the coupon is up, its view is modal for VoiceOver. Haptics:
the drop, the cheer and Keep playing's ticket landing in the tab; none for Order your drink, where
nothing lands (DECISIONS, Haptics in round).

## Reaching each state (dev panel and dev strip)

The dev strip (on every screen) has Hole in one, Coupon HIO (a hole in one with the coupon feature switched on), Last turn, Coupon and Redeem on the round and does not cover the round, so a moment plays while you watch; its Replay rewinds to just before the last hole in one and plays it again (anything after it is lost).

Start a round: Dev panel › Round › 2–6 › Join a new simulated round, then go through Pick your
ball, Your name, Your group and Join the round. Then use Sensors · turn › Ball on tee 1, and pause
autoplay.

- **With the coupon:** Hole in one · coupon › Hole in one, on a live ball with no strokes. Every
  hole in one plays the coupon. Tap either button.
- **A later one:** as The coupon feature off (below).
- **The coupon feature off:** Hole in one · coupon › Coupon feature (switch off), then a new round, then Hole in one · coupon › Hole
  in one.
- **Two in quick succession:** Hole in one · coupon › Two holes in one. The live ball and the next ball both
  hole in one.
- **As the round ends:** Hole in one · coupon › To the last turn (it plays every turn but the round's last, two
  strokes each), then Hole in one · coupon › Hole in one. Results comes after the moment.
- **On the last ball of a hole:** Autoplay until the last ball of a hole is live with no strokes,
  Pause, then Hole in one · coupon › Hole in one.
- **Missed:** open Scores (tap "Hole N" or the ring), Fix a score (the pen) or Your group (top
  left), then open the full panel from the dev strip, use Hole in one · coupon › Hole in one, and go back (and
  close Your group). The moment plays as the hole view shows. Autoplay on to the next hole's first
  tee before going back: nothing plays, and the dot shows if it was the first.
- **The dev panel itself does not skip.** A hole in one made from the panel holds the turn at
  once, and its moment starts as you go back to the round (the dial lends its ball only on
  screen).
- **Redeemed on another phone:** after the first, Hole in one · coupon › Redeem it (another phone). The dot
  goes. `Coupon · …` in the panel shows none, waiting or redeemed.
- **Each venue:** Dev panel › Venue. **Reduce Motion:** iOS Settings › Accessibility › Motion.

## Differences from the walkthrough (built as the walkthrough unless listed)

- **The prize is always the free drink.** The walkthrough draws a drink (65%) or a snack (35%)
  at random. GLOSSARY speaks of a free drink, and a prize must be the same on every phone, so it
  belongs in the round's data, not a random draw on one phone. OPEN: Coupon prize.
- **"Order your drink" opens Order at once** on Drinks, the ticket already in it (owner, 15 Dec).
  The walkthrough drops the ticket into the tab first and opens Order as it lands.
- **The turn is held in the view, not the game.** The walkthrough passes the turn itself only
  after the moment. Here the game passes it at once (the sensors go on), and the screen shows the
  turn held (`holdTurn`), so nothing that happens meanwhile is lost.
- **Missed, played on coming back.** The walkthrough holds a moment while editing. Here one that
  cannot play now plays on coming back to the hole view, only if it is still the latest and its
  hole is still being played (owner, 18 Dec).
- **Reduce Motion** follows the app's rule (fades only). The walkthrough's `calm` keeps the
  letters' timings without their movement but still drops the ball.
- **No text in the player's colour (after the phone check, 6 Dec).** The walkthrough's Tint pick
  sets a later one's "Hole in one!" in the player's colour on a 2 px shadow. On the phone it read
  badly, so every title is white over the coupon's dim and the venue's text colour otherwise, with
  no shadow. Only the ripples keep the player's colour.
- **The colours of the dim and the ticket** are the walkthrough's for CYNC only; other venues
  derive theirs from their ground and ink (owner, 18 Dec).
- **The ticket is Order's Card, at Hero size (owner, 15 Dec).** The walkthrough's ticket is
  290 × 150 with three lines ("ON THE HOUSE" caps, "Free drink", "Use it today") and a drawn
  glass. Here it is the same two-line card as Order's, grown (104 high, the screen's width less
  the insets), so the ticket you see land is the one Order shows. The line under it drops "On the
  house." (the ticket already says it): "Order it now, or later from the Order tab."

## Shared components

| Component | API | Used later by |
|---|---|---|
| `BallDial` (`components/dial/ball-dial.tsx`) | new: `lend(seat, onStill(pose))`; the moment shows it again itself (pose opacity). The seat's shadow follows its pose's opacity. `DIAL_PITCH`, `DIAL_PRINT_SCALE` exported. | |
| `DialCircle` | new: `hidden` (fades out 240 ms ease-out after 60, back 300 ms ease-out; reduced 200 ms both ways, no delay) | |
| `Ball` | the cup is now the walkthrough's flat cup, a Skia runtime shader (`cup-shader.ts`), sized with the hole. `cupLip` per venue. | the ball spike |
| `hole-in-one.ts` (`components/ball/`) | the drop's worklets (`holeOpening`, `holeClosing`, `holeLook`, `holeSink`, `holeShadow`, `HOLE_CLOSE_AT`), shared with the ball spike | |
| `PrimaryButton` | new: `height` (60 here) | |
| `TextButton` (`components/buttons/text-button.tsx`) | `label`, `onPress`, `height` (48) | Results |
| `BottomNav` | new: `orderBadge` (the dot, popping in; Order's label says "free coupon waiting") | Order (M2) |
| `Coupon` (`screens/round/hole-in-one/coupon.tsx`) | `width`, `print`, `sheenStyle`: the shared `TicketFace` at `holeInOneLayout.coupon`, with the sheen | |
| `TicketFace` (`components/ticket/ticket-face.tsx`) | `size` (`TicketSize`), `width`, `print`, `name`, `line`, `used`, `children` (over the paper); `useTicketWidth` | Order's coupon ticket |
| `HoleInOneLayer`, `useHoleInOne` | the moment, and its queue and hold | |
| Text variants | new: `momentTitle`, `aceLine`, `momentLine`, `couponPrize`, `couponLine` (`couponCaps` went with the three-line ticket) | |
