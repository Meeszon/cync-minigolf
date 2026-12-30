# Order

Drinks and snacks, brought to the hole you are on or to a table, on one tab you pay at the end. Built from All screens (Order · drinks & snacks, Hole-in-one coupon, Order · at a table, Order · the tab) and the walkthrough's Order page, which are the same screen. "Tab (ideas)" and "Order at a table" are not the spec. Sizes are the artboard's (390 × 844, CYNC); colours and type come from the venue's theme.

## Getting there

- The nav's Order tab on Join, the round, Stats and Return balls. Order sits left in the nav: the page glides in from the left over the screen you came from, and back out to it. The nav keeps that screen's look, with Order lit and the centre as the way back.
- Order is a layer over the screens, not a route: built the first time it opens, then only shown and hidden, so it opens as fast as the glide and keeps its scroll and category (owner, 8 Dec: building it on every open took about 2 s in Expo Go). Put away it stays mounted at opacity 0 (not display none, which unmounts its native views and rebuilt them on every open), and opening re-renders only the layer, not the page. The screen under it glides its content out and back in, and counts as covered (camera off, hole in one skipped) once Order is all the way in, so it does not re-render during the glide. A table's link (`cyncminigolf://order?table=12`) is a route that sets the table and opens the layer.
- The cart, the tab and the table live in a store, so they are there when you come back.
- **Help opens by itself** the first time Order opens in a visit, on no other page (owner, 28 Dec). It opens 700 ms after the page and its menu are up, 120 after a coupon's landing would end (`motion.orderMenu.help`); a coupon that comes in meanwhile starts the wait again. It waits for the menu to be on top: not over Your order, a sheet or the table scanner. Left before it opened, it keeps its turn; opened with the ? first, it counts as seen. `helpSeen` is saved with the order, so a relaunch keeps it and a new visit (or 12 hours, as cards) clears it.
- In a round: from going on to the round until it ends. Anywhere else only a table works.
- A hole in one that comes in while Order is open is missed: it plays back on the hole view if it is still the latest and its hole is still being played (GLOSSARY).
- "Order your drink" on the coupon opens Order on Drinks at once, the ticket already resting under the title (no flight, no landing; owner, 15 Dec).
- Its Stats tab (outside a round, and on Round not started) closes Order and opens Stats over the screen under it, as Scores shows under it in a round: Stats glides in as Order goes, and that screen's content stays out until Stats goes. On Stats itself it just closes Order.

## Menu and Your order

One screen, two layers. The header buttons and the nav hold still on the swap.

- Header: the map pin (Bring it to) ⇄ Back in the same left circle; "Order" ⇄ "Your order" glides half as far as the content; Help top right, as on every screen (owner, 8 Dec: the board has Help left and the pin right). The header holds still on both, whatever the scroll (owner, 29 Dec).
- Glide, sideways: out 12 in 140 ms, in from 24 in 260 ms after 80 ms. The nav fades out on Your order (200 ms). A swipe to the left on the menu goes to the centre; on Your order only a swipe from the left edge goes back, to the menu (native; not while placing).

### Menu

- Vertical rhythm: three steps only (`orderRhythm`): 12 between items (cards, Your order's lines, the bottom stack, the stuck tabs under the header), 20 from a part to what it leads to (title → coupon, tabs → first card, pill → nav, lines → sums), 32 between sections (header → title, title or coupon → tabs, last card → pill). Gaps inside a block (title → line 4, the card's 2 and 4 between its lines) are the type's, not the rhythm's.
- Content from 130 (32 under the header), 24 at the sides. Sticky tabs, Mask (owner, 14 Dec, from the prototypes): the header row holds still; the title or status, the coupon and the cards scroll as one, and the tabs ride up with them until they stand 12 under the header, then stick there. The tabs and the mask's cut round them sit in the scroll's content, so they scroll natively until the tabs stick; only then does the scroll hold them. One mask over the scroll, no colour bands (the ground shows through):
  - under the header: gone at the header's bottom, whole at the title's top at rest (cosine), so nothing shows behind the buttons;
  - from 12 above the tabs to their bottom nothing shows, moving with the tabs, so their fill never has a card behind it; stuck, that hides all between the header and the tabs;
  - what these two hide takes no taps either, and a drag that starts there still scrolls;
  - under the tabs a 48 cosine fade that grows in over the first 40 of scroll, so a resting first card is never dimmed;
  - at the bottom: whole down to 200 above the bottom (just over the View order pill), gone at the nav's icons (64).
- The coupon's room opens and closes in the scroll; the tabs' resting place moves with it. A tap on the status bar scrolls to the top.
- Title "Drinks & snacks" (24/34) and a 15/21 line at 75%: "Brought straight to whichever hole you’re on." / "Brought to table 12." / "Scan the code on your table to order."
- Drinks · Snacks · Sweets, 32 under the title (or the coupon), the first card 20 under them: 56 high, radius 22, 6 padding; a white 44-high thumb, radius 16, slides in 300 ms; labels in normal case in the item names’ font (`orderLineName`, 16/21 semibold; owner, 28 Dec: no capitals), a dark copy clipped to the thumb. The columns are equal while every label fits with 6 at its sides; else each is as wide as its label with 16 at its sides, and the row scrolls sideways when they do not fit together (the picked one scrolls into view, 40 of the next beside it; none is wider than 0.62 of the row). With one category there are no tabs: the cards start 32 under the title or coupon. The list comes in from its side (24, 260 ms). Switching with the tabs stuck puts the new list just under them (they stay stuck), the leaving one going from where it was; at rest nothing scrolls. A short list still leaves room to scroll the tabs to stuck.
- Cards: 96 high, radius 24, gap 12, 12 padding: a 72 picture box at the left, standing 4 into the bottom padding, so it starts 16 from the card's top, level with the name, then name 16/21, detail 13/18 at 75%, price 16/20 ("Free" and the struck price beside it only while coupons cover every one of that item in the order; a price of zero reads "Free"). The picture is a bottle photo (square, the bottle cut off at its bottom, no shadow, as on the board), sized so the bottle's top meets the box's top and its bottom the box's bottom (the photo 86 square, its empty top standing above the box). Every item shows one of the five bottle photos as a stand-in: the five bottles their own, the others in turn through Coca-Cola, Lemonade, Iced tea, Water, Beer. An item with a picture the app does not know shows the basket icon. The photos are fetched into the image cache shortly after launch. A price too wide for the room beside the stepper gets smaller, never cut. On screens under 350 wide the picture is 48.
- Stepper, 110 × 40, at the right: − (40, glass), the count (30), + (40). At 0 only a white + with an ink icon; once there is one − and the count fade in and + cross-fades to glass (180 ms). Numbers tick 4 up or down in 180 ms. At 99 of one item the + is dimmed and off; VoiceOver adds "99 is the most you can order". The list ends 108 above the nav (32 over the pill's top), with the pill shown or not.
- White pill, 56 high, 20 above the nav (126 above the bottom), only with something in the order (opacity 200 ms, rise 8 in 320 ms): the count in an ink circle, "View order" ("Add to tab" with a tab open), the amount before tax with the coupon taken off ("Free" for $0); the tax shows from Your order on (owner, 15 Dec).
- A category with nothing in it is left out. With nothing on the menu at all, the page says "Nothing on the menu right now." with Try again, as when the menu could not load. A tab that is open, or just closed, keeps its status and tile in the title’s place there, so it can still be looked at and paid. The coupon ticket only shows with a menu.

### Status (in the title's place)

The title rises after 60 ms, the line after 150, the tile pops after 240.

- On its way: "Order’s in." / "Being prepared, we’ll bring it out." or "Being prepared for table 12." ("Being prepared" shimmers, 2.4 s). A 64 tile, radius 20, with the first item's picture and a count badge, opens the Receipt.
- Delivered: "Tab’s open." / "$X so far. Pay at the end.", or "Nothing to pay so far." while it is all free. The tile shows a receipt and opens Your tab.
- Closed: "Tab closed." / "Thank you! Paid $X.", or "Thank you! Nothing to pay.", until the next order.

### Coupon ticket

Under the title while a coupon is unused, 20 under it; not a button. One ticket for every coupon held, with a count. Unused coupons outlive their round: Order keeps every one this phone has seen, from every round (a day pass's rounds, other receipts at the same venue), until each is used or the visit ends (the tab paid, or 12 hours, as cards; owner, 18 and 21 Dec), with the Order tab's one dot (no number) on Join and Stats. The stub keeps the print colour of the ball that earned the coupon for as long as the coupon exists: after Play another round, after leaving, over a relaunch and while the ticket leaves (owner, 29 Dec). The colour's name is saved with the coupon (`OrderCoupon.colorName`). With several held it is the colour of the one used next, the oldest. Only a coupon saved before this, whose round is gone too, takes the ink colour. 342 × 76, radius 20, notches at x 64, a 64 stub in the earner's print colour with a 32 cup. Two lines in the menu cards' voice: "Free drink" (16/21 semibold, `#1F2124`) over "Any drink, on the house" (13/18, `#64686D`); with two or more, "2 free drinks" over "Any drinks, on the house". Once drinks use them the line names them as a list: "On your Lemonade", "On your Lemonade and Cola" (each drink once), with what is left after it: "On your Lemonade · 1 more free drink", on two lines when it needs them; the words are the same soft near-black on every venue and course (`ticketColors`; owner, 21 Dec); a 24 dashed circle at the right fills with the print colour and a check once every coupon is used. Lands from −14 at .97 scale (460 ms after 120), the first time Order shows that coupon; after "Order your drink" it is already in place. One coupon covers one drink: an order uses as many as it has drinks, on the priciest. Once it goes through, the ticket counts only the coupons left, or goes. The hole-in-one moment shows the same card grown (`TicketFace` at 104 high; hole-in-one.md).

### Your order

- From 32 under the header, 12 apart; the sums box 20 under the last line. Bigger phones keep the sizes; a third of the height beyond the 13 mini's (`roomY`) goes over the first line, the rest stays above the bottom stack (`yourOrderLayout.room`). Lines are the menu's card without the detail line and with a smaller picture, 56 and centred in the height (48 under 350 wide): name (one line, a long one ends in "…"), price, − n + with both buttons glass. Emptying the order glides back to the menu.
- Money: Subtotal, Coupon (Coupons with two or more) if any, Sales tax, a line, Total (24/30). The list scrolls under the header as the menu does: it starts at the header's bottom and is whole 32 below it (`EdgeFade`), so nothing shows or takes a tap behind the buttons and the first line at rest is not dimmed. At the bottom the same fade, gone 166 above the bottom (8 under the top of the tiles).
- The bottom stack is 12 apart: the button, the place and the card side by side over it, and a refusal over those when there is one; the list's end keeps the same 74 over the stack's top, with a refusal or without.
- **Where it is brought** (owner, 28 Dec): with the card, over the button: "Bring it to" and "The course" (owner, 29 Dec), "Table 12" once a table is scanned, or "Not set yet" with nowhere to bring it (the button then says "Scan your table"). A tap opens Bring it to, the same sheet as the menu's pin; picking, or scanning a table from there, comes back to Your order. It is no step: the button places the order in as many taps as before. VoiceOver: "Bring it to: Table 12. Change". Its look is below.
- First order: "Open tab on / Visa •••• 4242" (bottom 108) opens the cards; "Open tab · $X" (bottom 40). Nothing says beforehand that it opens a tab and is paid once, not over them (owner, 28 Dec) and not in Help (owner, 29 Dec). With no card yet it reads "Open tab on / Add a card" and Open tab opens Add a card.
- With a tab: the card says "On your tab / Visa •••• 4242" and opens Your tab; "Add to tab · $X". "Free" in place of $0.
- Nowhere to bring it: the button says "Scan your table" and opens the scanner.
- Busy: a spinner, about 1.1 s (600 ms when it is free).
- Declined: "**Card declined.** Nothing was held. Try another card." 12 over the stack and a 2 px white ring on the card; tapping the note opens the cards.

#### The place and the card

Two glass tiles side by side (owner, 28 Dec), the place left and the card right (`order-tiles.tsx`, measurements in `yourOrderLayout.tile`). Glass (`stepperFill`) as the − and + of the lines, because dark boxes only hold information; the white button stays the one loud thing.

- 66 high, radius 20, equal widths (159.5 on the 13 mini), 8 apart so they read as a pair. Inside: 14 left, a white 34 circle, 10 to the words, at least 8 right; 2 between label and value. The longest words keep 17 or more to the right edge on a 375 screen and 10 on a 360 one, at every venue.
- The circle is the one in the sheets the tiles open, smaller: the map pin for every place, the card's brand mark, or a plus ("Add a card"). Only "The course" differs from its sheet, where "Where you’re playing" keeps the flag so the two rows stay apart (owner, 29 Dec). It is dashed while there is no place or card.
- One line each, made smaller when it does not fit (a 320 screen, larger text): the label ("Bring it to"; "Open tab on" or "On your tab") over the value. The mark names the brand, so the card is "•••• 4242" and a Mastercard is no longer than a Visa. The tab's total after this order is not shown, only said by VoiceOver.
- A declined card rings its own tile only.

## Sheets

The app's sheet, at most the screen − 80 high (padding 28 20 20, the app's).

- Vertical rhythm, the menu's three steps (`orderSheetLayout`): 20 between a sheet's parts (title → chips or box, chips → box, box → buttons); 12 from a box to the small line under it, between the buttons at the foot (button → quiet button, the refusal over Pay), between the blocks in a box (lines, rule, sums, rule, total; the tab's orders) and between the card form's fields (12 across too). Inside a block the type's own: title → its line 6, the rows of a block (lines, sums, an order's time and its lines) 6, the chip's 2. The dark box is padded 20 top and bottom, 18 at the sides, as is Your order's sums box; a box of tall rows (cards, Bring it to) only 4, the rows carry their own room.

- **Long lists:** the box's total stays put under the list; the list fades over 24 at an edge that hides more, and only there. Your tab opens at its newest order. Item names wrap.
- **Open a tab on:** the cards added this visit (none at first: guests have no account), 64-high rows: a white 40 brand circle, "Visa •••• 4242", "Expires 08/28", a radio tick; "Add a card" with a dashed circle; Cancel.
- **Add a card** (in the same sheet): number in fours, MM/YY, CVC, ZIP; 52-high fields, radius 16; "Kept for this visit only."; Add card / Back (with no card yet it opens on its own and Back closes the sheet). A first digit 2 or 5 is Mastercard, else Visa. Only the brand, last four and expiry are kept. A date that has passed is refused like one that does not exist. Where the sheet cannot rise clear of the keyboard, a full ZIP code puts the keyboard away; so does a refusal, everywhere. While it is added the button is busy and the sheet stays; if it fails, the refusal note stands over the button until a field changes: "**Card declined.** Check the details or try another card." or "**No connection.** Your card wasn’t added. Try again."
- **Receipt:** "Today, 7:54 PM · Table 12" ("Dec 8, 7:54 PM" once that day is over), the lines ("Free" for one that costs nothing), the coupon ("Coupon · Free drink", "Coupons · 2 free drinks"), Subtotal, Sales tax, Total, "On your tab · Visa •••• 4242", Done.
- **Your tab:** "On Visa •••• 4242"; per order its time (· Table N), Being prepared or Delivered, and its items; "So far, incl. tax"; Close tab / Keep ordering.
- **Close tab:** "Tip once, for everything on the tab"; No tip / 15 / 18 / 20% with amounts, 18% at first, on the subtotal minus the free drinks; Tab so far, Tip (18%), Total; Pay $X ("Close tab" when there is nothing to pay) / Back.
- **Tab closed:** "2 orders" (a tab can span rounds), every line, Subtotal, Coupon, Sales tax, Tip, Paid; "Visa •••• 4242 · receipt sent to your email"; Done.
- **Bring it to:** "Where you’re playing / We follow your ball" and "At a table / Scan the code on your table" ("Table 12 / Scan again to change table"); Cancel. Outside a round it is "Your table" with only the table, or "Table 12 / We bring it to this table" and Done. Picking a table opens the scanner after 220 ms.

## Table scanner

A layer over the screen (opacity 240 ms, rise 24 in 360 ms): × and "Your table", Join's camera window, "Point at the code on your table." On a find the corners close, a white pill says "Table 12" with "We’ll bring your order here.", and it goes back after 1.3 s.

## Differences from the board

- Spacing (owner, 15 Dec: "too many different spacing sizes"): every gap is one of 12 / 20 / 32.
  - Title → tabs 32 (board 36: 28 + 8); with the coupon, coupon → tabs 32 too. Same as Stats' numbers → period switch.
  - Tabs → first card 20 (board 18: 10 + 8). Same as Stats' switch → rail and Pick your course's title → island.
  - Pill 20 above the nav (board 16, bottom 122 → 126); the list ends a section (32) over the pill, 108 above the nav (board 220 from the bottom, 114 above the nav, 42 over the pill).
  - Your order: the sums box 20 under the lines (board 12 + 4 = 16); the note 12 over the tile (board 8, bottom 180 → 184); the refusal's room 70 (was 58), so the list's end stands as far over the stack in every state. The sums box padded 20 top and bottom (board 14 and 16), its parts 12 apart (board 10), Subtotal / Tax 6 apart (board 2).
  - Sheets: the box padded 20 top and bottom (board 16), its parts 12 apart (board 10); a receipt's lines 6 apart (board 10), the sums 6 (board 2); Your tab's orders 12 apart (board 16, and 16 to the line under them). The note under a box 12 (board 14), the quiet button 12 under the main one (board 12, kept), the refusal 12 over Pay (board 20). Add a card: fields 12 apart (board 10), the buttons 20 under the fields' line (board 16) and 12 apart (board 10). On a 375 × 812 phone Add a card is 10 taller and still rests 6 over the keyboard; the box gives way and scrolls in a long receipt or tab.
- Coupon ticket (owner, 15 Dec, the Card pick from the prototypes): 76 high with a 64 stub and a 32 cup (board 96, 76 and 41), two lines ("Free drink" / "Any drink, on the house") in the cards' type instead of the board's three ("On the house" caps, "Free drink" 18 bold, "Pick any drink, it’s on us"); the circle 24 (board 28). The tabs still stand 32 under it.
- Cards (owner, 15 Dec: "the pictures feel too big, the screen cramped"): 96 high with a 72 picture (board 104 and 88). The words get 16 more width (on a 375 screen 97 instead of 81 next to the full stepper), and the bottle's top lines up with the name. Every item shows a bottle photo for now (owner, 15 Dec: "I only want to see images"); the board draws each item. Your order's lines are the same card with a 56 picture, so more of the name fits (owner, 30 Dec).

## Rules

- The first order opens a tab on a card: held, not charged. Later orders go on it; one tip and one payment when you close it. Closing it ends the visit: the cards added go with it. Staff close a tab left open at the end of the day.
- An order is being prepared until it is delivered: 9 s in the fake service, or one more hole played, or 90 min.
- A table holds until your ball is on the next tee; then orders follow your ball again. A table's code scanned with the phone's own camera opens Order with the table set.
- Money is in cents. Sales tax is per venue (8%), on the subtotal minus the free drinks.
- A placed order keeps its items' names, prices and pictures as they were bought: a changed menu never alters a receipt or the tab. Items no longer on the menu leave the order being made, the rest stays.
- A drink that costs nothing uses no coupon.
- A coupon is the round's: any phone, once. The coupons an order uses (the oldest held first) are redeemed with it, all or none, never by an order that is declined. Redeemed by their lasting ids (`RoundService.redeemCoupon`), so they still work after the round is left; outside a round the order needs a table. If any was used already (`couponUsed`), the order isn't placed and the ticket recounts without the coupons it tried; those still unused in the round come back with the round's next change.
