# CYNC Minigolf: domain language

The words the code, the contract and the designs share. When code names something, it uses these names.

## Glossary

**Round**: one game of minigolf, played by one group from the first tee to the last hole. One round belongs to one receipt, except on a day pass.

**Join code**: the QR on the receipt, with a 4-digit code as fallback. It identifies one round. Scanning it or typing it joins that round.

**Day pass**: a receipt that pays for a day of play, not one round (PAR). After a round's Results the group starts the **next round** themselves, with the same balls and players; the balls are returned only when the group is done for the day. At venues without day passes one receipt is one round.

**Ball**: one physical, coloured ball, tracked by the course system. A ball is the scoring identity: strokes are counted per ball, not per person or phone. A round has 2–6 balls.

**Player**: the person playing a ball. One player per ball, one ball per player. A player has a name. If nobody types a name, the ball's colour is the name.

**Phone**: a device that has joined the round. Phones are optional: one phone can run the whole group, or every player can join on their own, and anything in between works.

**Claimed ball**: a ball that a phone took for its player when joining (Pick your ball). Only that player edits the name of a claimed ball. Until the player goes on from Your name the phone can let go of it again (**released**: an open seat once more).

**Open seat**: a ball no phone has claimed. Any phone in the round can name it.

**Game state**: every phone sees the same round: the same turn, scores and events. The app does not need to mark which player is "you".

**Balls returned**: the front desk has checked the group's balls back in (or closed the round by hand). The round service says so with `roundEnded`; until then Return balls asks the group to bring them back.

**Hole in one**: a ball sinking on its first stroke on a hole. It plays a moment on the hole view; one that comes in while the guest is elsewhere (Scores, a sheet, the app in the background) plays on their return if it is still the latest and its hole is still being played. On Scores an aced hole is a solid white tile; there is no flag.

**Coupon**: every hole in one earns one coupon for a free drink. It belongs to the round, not to a phone: any phone in the round can redeem it, once. A coupon covers one drink. Unused ones stay on the phone after the round, across rounds and receipts, until each is used or the visit ends.

**Tab**: what this phone's orders go on. The first order opens it on a card (held, not charged), later orders are added, and it is paid once, with one tip, when it is closed. Staff close a tab left open at the end of the day.

**Table**: where an order is brought instead of the hole you are on, set by scanning the code on the table. It holds until your ball is on the next tee.

**Visit**: a group's time at one venue, from its first receipt until it leaves. Coupons and the tab live for the visit. A receipt from another venue starts a new visit.

**Venue**: a minigolf business the app is branded for (CYNC, PAR, Tap Ins, Sand Valley). A venue has a brand (colours, fonts, logo), rules (stroke cap, course) and features (Order, coupon, Stats, each on or off). Each venue ships as its own app.

**Course**: the holes of the venue, in order, each with a number and a par. It comes from the round service. Until the real course exists, a made-up 18-hole course stands in (the dev tools can start a round on a made-up 9-hole one).

## Hardware

- **Ball sensor**: each ball detects each of its own strokes.
- **Tee sensor**: each hole's tee detects a ball being put down, which tells us which hole a ball is on and that its turn begins. Every ball is put on the tee at every turn. A ball on the first tee starts the round.
- **Cup sensor**: each hole's cup detects a ball going in.

The app works out the turn, totals, vs par and rankings from these events. The backend does not compute them.

## Rules

- **Scores**: any phone can fix any player's score ("Fix a score"). The fix shows up live on every phone.
- **Names**: a phone can edit its own player's name and the names of open seats.
- There is no host or owner role.

## Game rules

- **Play the hole out**: each player plays a hole until their ball is in the cup, then the next player starts.
- **Turn order**: the order of the group. When a ball is done with the hole, the app names the next unfinished ball in that order as **up next**, and waits for it.
- **A turn starts on the tee**: the ball that is up is **in play** once it is put on the tee. Until then the app shows who's up and an empty spot.
- **The sensor decides**: if a different ball is put on the tee while the app waits, that ball is up and in play instead. A ball put down while another is still playing the hole waits its turn: it is in play as soon as that ball is done (several waiting go in turn order). A ball that strokes without being seen on the tee is in play from that stroke, even if another ball was. The order is a suggestion and is never enforced. Players don't pass the turn by hand (the tap and swipe in the designs were only for testing the visuals).
- **Stroke cap**: a venue setting, 15 for now. Counting stops at the cap: strokes past it are not counted, so the hole's score stays at the cap. Nothing is forced: the ball is not finished and the turn stays with it until it is holed (or another ball strokes, or it turns up at a later tee). A fix is held to the cap. Nothing on screen shows it.
- **Unfinished hole**: a ball that turns up at the next tee without holing keeps the strokes it had. Fix a score can correct it.
- **Round end**: the round ends when every ball has finished the last hole. When the round service ends it first (balls returned or the desk), a ball still on its hole has left it: its strokes count, as for any hole left; a hole with none stays uncounted.
