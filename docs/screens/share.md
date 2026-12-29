# Share (M3, pulled forward)

Share comes from Results' Share button (top right) as its own page (`/share`), gliding over
Results; × glides back to Results where it was (step, race, flyers all kept). Three paper
scorecards in a swipe carousel, dots under them, and one primary button: "Send to group" (the
phone's share sheet). Save to Photos is the header's right button.

Sources: App walkthrough › `shareFlow` ("Share · Keepsake", the picked flow) and its `.ks-*`
styles; the same flow sits on All screens › Results-Podium. Numbers are artboard points (390 ×
844) and milliseconds. The walkthrough's share sheet, photo picker and group chat are stand-ins
for the phone's own; the app uses the real ones (see "Differences").

## Where every value comes from

`src/screens/share/share-view.ts` words everything; the screen counts nothing.

| On the card | From |
|---|---|
| Places, names, totals, dot colours | `resultsPlayers` (`src/domain/results.ts`: `game.ranking`, `game.players`, `ballColors`) |
| Headline ("Mike takes it!", "It’s a tie!") | `outcomeOf` (`src/domain/results.ts`), worded by `results.headline` in the catalogue |
| Red circle on a total | every player placed 1st |
| Every hole: strokes, the red "1" | `game.scores[ball].holes[]` (`strokes`, `holeInOne`); no strokes shows "–" |
| "Out" / "Tot" | the first table's own sum / the round's total |
| Shaded row | the ball this phone claimed (`claimedBall`) |
| Logo and its label | the venue's seat mark; "CYNC MINIGOLF", "MINIGOLF" (PAR), "TAP INS" |
| Date ("Tue, Dec 8") | the day Share is opened (OPEN: Share card date) |
| Share text | `🏆 {headline} ({venue app name}, {N} holes)` then `{place}. {name} {total}` a line |

## Layout

- **Header**: the shared `ScreenHeader` "Share"; × ("Close") on the left, Save to Photos (download
  icon, `SaveButton`) on the right.
- **Carousel**: the room between the header and the button. The centred card's middle is at
  (room − 32) / 2 from its top (400 on the artboard); every card is 318 wide in a 420 tall slot,
  centred in it, shown at 0.9. Cards are 302 apart (286 + 16). The one off-centre is 6% smaller
  and dimmed (18% black); the centred one is tilted (−1.2°, 1°, −0.8° for cards 1 to 3).
- **Dots**: 7 points, 40% white (100% for the card in view, crossing over as you drag), in
  20-point tap targets 4 apart; 22 under the tallest card (at most 300 from the centre), the same place for
  every card.
- **Button**: the primary button, 20 over the safe area's bottom (734 on the artboard). "Send to
  group"; on the photo card without a photo "Add a photo", and Save is dimmed (its icon at 40%).

### The paper

Paper `#F7F2E6`, corners 6 at the top and 14 at the bottom, shadow `0 8 20 / 14%` and `0 1 3 /
10%`; a row of punched holes along the top (radius 3, every 12, 42% black). Text in the venue's
ink, always at its own size: the picture does not follow the phone's text size. Padding 22 / 18 / 16.

- **Head**: the logo (16 tall; PAR's 19) and its label (display 700 12, +0.06 em), the date on the
  right (12/16, 80%).
- **1 Totals**: the headline 16 under (display 700 24/28, −0.5; 20/24 over 8 letters, 18/22 over
  12, and smaller still when it would not fit on one line), "N holes · N players" 4 under (12/16, 80%), the list 12 under: rows 48 with a dashed line
  (14% black) between them; place (12, 70%, 14 wide), a 12 dot with a 1.5 ink ring, the name
  (15), the total (display 700 16). The winner's total gets a hand-drawn red ring (`#D7191C`, 2,
  −6°).
- **2 Every hole**: "Every hole" 12 under the head (display 700 20/24), then the grid 12 under it,
  6 wider each side: "Hole", the hole numbers, "Out" / "Tot" (12/16, 70%); a row per player (name
  600 in 84, totals 700 in 30), dashed lines under every row. 18 holes: two tables (1–9 with Out,
  10–18 with Tot), 10 apart. 9 or fewer: one table at 14/20 with 9 above and below each row (name
  82). A hole in one is a red 16 circle with a white "1" (20 in the big table).
- **3 With photo**: the photo slot on top, 180 tall, edge to edge. Empty: the venue's ground, a
  56 white circle with the camera icon, "Add a photo" (display 400 16/20) 12 under it. With a
  photo: the photo, cover; a 32 change button (28% black, swap icon) 16 from the top and 12 from
  the right, not part of the shared image. Then the headline 14 under (20/24 at most), "date · N
  holes", the list 8 under with rows 26 and names and totals at 14.

## Motion

- **Coming in** (the app's glide, as every page): Results glides out (140 ms, 12 points), Share's
  parts glide in 80 ms later (260 ms, from 24): the title at 0.5 of the distance, the cards at 1,
  the dots and the button at 0.66. The first card is laid down as it comes: from 16 points lower,
  −2° and 97%, 420 ms after 80 ms (the out curve), nothing bouncy.
- **Going back** (×, or on native a swipe from the left edge, where the cards don't take the finger):
  the same glide the other way; Results comes back as it was.
- **Swipe**: the cards follow the finger 1:1 (they take it after 6 points sideways; more up than
  across gives it up), rubber-band at both ends (35%). Letting go turns a card past a quarter step
  or at 0.35 points/ms, then settles on a spring (stiffness 170, damping 26) that keeps the flick's
  speed. A tap on a side card goes to it; a dot goes to its card.
- **Button label**: the primary button's own swap as the card in view changes.
- **Photo**: shown 260 ms after the picker closes; the empty slot cross-fades to it (220 ms).
- **Saved**: the download icon becomes a tick (from 50%, 260 ms on the out curve) for 1.4 s, then
  fades back (200 ms). VoiceOver hears "Saved to Photos".
- **Reduce Motion**: no lay-down, the cards jump to their place, the photo shows at once; the page
  glide is a fade.
- **Haptics** (DECISIONS, Haptics): a tick as the spring brings a new card home, a tap as the saved tick pops in.

## Actions

- **Send to group**: the card in view is captured (`react-native-view-shot`, PNG at the phone's
  scale) and handed to the iOS share sheet (`Share.share`, `url` plus `message`). Totals and With
  photo go with the share text, Every hole alone.
- **Save to Photos**: asks only to add to Photos (`expo-media-library`, write-only), then saves the
  same PNG. Refused: a toast "Allow Photos in Settings to save the card".
- **Add a photo**: the iOS action sheet "Add a photo to your scorecard" (Take photo / Choose from
  library / Cancel), then `expo-image-picker`. A refused camera: a toast. A tap on the empty slot
  does the same. The photo stays for the round (`navigation/share-photo.ts`, memory only): Share
  opened again shows it; leaving the round drops it (owner, 18 Dec).
- Anything that fails: a toast "That didn’t work. Try again."

## Accessibility

The carousel is one Adjustable element ("Totals, 1 of 3"; swipe up or down for the next card); the
dots are tabs ("Card 2 of 3", selected). The header buttons and the primary button read their
labels.

## States

- Out of the round (left from the dev panel): back to Join a round.

## Differences

- The walkthrough's share sheet, photo picker and group chat are drawn stand-ins; the app opens the
  phone's own (the chat is whichever app the player picks).
- The walkthrough's card is laid down on the page as a layer over Results; here it is its own page
  with the same glide.
- Ties are not designed; as built (owner, 18 Dec).
