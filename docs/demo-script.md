# Demo script: the market stand, 21 January 2027

One person runs the stand. Walk-up visitors try the app on the owner's iPhone while a small putting mat stands in for the course. The owner presses the "sensors" on the laptop console, so the phone seems to follow the real ball. It is a try-it-for-a-bit stand, not a game: nobody has to finish a hole.

Decisions behind this script: the wayfinder map [The market demo on 21 January 2027](https://github.com/Meeszon/cync-minigolf/issues/1).

## Before the day

- Dress rehearsal on both networks (school wifi and the laptop's hotspot), with the stream, the console and the receipts.
- Check that the phone can reach the laptop on the school wifi (`npm start` once). If it can't, the hotspot is the network.

## Before opening

1. Phone and laptop charged, with a charger or power bank for both.
2. School wifi or the laptop's hotspot up.
3. `npm run demo` in one terminal and `npm run receipt` in another, the app open in Expo Go (no dev strip on the phone).
4. The AirPlay receiver on the laptop showing the phone.
5. The console page (`http://localhost:8090/console`) open and connected: no red "phone not connected".
6. PAR picked on the console's venue picker, Next visitor pressed once.
7. One test scan and one test stroke, then Next visitor again.

## The laptop screen

- The phone stream, big, facing the visitors.
- The receipt beside it, facing the visitors.
- The console in a small window on the owner's side. The full dev panel stays on the laptop only, for emergencies.

## A visitor

A round has as many balls as the row of numbers under the venues on the console says, 2 to 6; it starts at 4. PAR is the default venue.

1. **Join.** The visitor scans the receipt on the laptop with the iPhone's Camera, or types its 4-digit code. Then Join → Pick your ball → their own name → Your group. The other balls keep their colours as names. When there is a queue, press **Skip to round** and hand over the phone mid-hole.
2. **Play.** Either the visitor holds the phone and putts, or the owner shows it to them. The console is in manual mode: the keys move the ball that's up.
   - The ball is placed: **On the tee**.
   - A putt: **Stroke**.
   - In the cup: **Holed**. Stroke then Holed on a ball's first putt is a hole in one, with its coupon.
   - A wrong press: **Undo last**.
   - They putt as long as they like. Nobody has to finish the hole.
3. **Optional, free form.** Show whatever fits the moment: Scores, Order (prefilled demo card, coupons), Results (**Finish the round**), PAR's Play another round on Return balls, Share, Stats, Fix a score.
4. **Next visitor.** From any screen. It wipes the phone (round, names, orders, coupons), prints a fresh receipt for the venue and number of players on the pickers, and the phone lands on an empty Join in that venue's look. If the phone missed it (locked, or the console red), joining the new receipt clears the last visitor's orders, coupons and Stats too.

**Another venue or another number of players:** pick it on the console before pressing Next visitor. The pick stays until you change it, and never touches the round being played.

## When something breaks

1. **The console shows red:** the round waits where it is, and the phone reconnects by itself once it can reach the laptop. The keys work again when the red is gone.
2. **The stream drops:** show the phone itself, and restart the receiver later.
3. **Expo Go or Metro dies:** reload. If it's still dead, switch to the web app in the laptop's browser.
