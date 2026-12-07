# Open questions

Each item is either a decision for the designer or something missing. Code that rests on an assumption is marked `// OPEN:` with the item's name.

- **Cap reached**: not designed yet. For now a ball at 9 strokes counts as finished on the hole and the turn moves on. Strokes past 9 are not counted, and a fix is held to 9. What does the screen show?
- **Event order and duplicates**: the contract adds a `seq` to every event, its place in the round's log, set by the round service. The app orders events by it and ignores a repeated `seq`. Confirm with whoever builds the backend.
- **Area font licence**: the files we have are a Blaze Type *trial* (for trials and client presentations only). Buy a professional licence that covers app embedding before any store release.
- **New Kansas licence**: confirm that it allows embedding in an app.
- **Tap Ins logo**: no clean source file. For now the artwork is taken from the App walkthrough.
- **Licensed fonts in EAS builds**: the fonts are gitignored, so cloud builds won't get them. Solve this before the first EAS build (an `.easignore`, or files kept in a private location). Until then a cloud build also prints Tap Ins' ball numbers in the Fraunces stand-in instead of New Kansas.
- **Apple Developer account**: needed for TestFlight. Is there one (personal or OWOW)?
- **Area trial glyphs**: the trial files have 87 glyphs and lack `$`, the comma, `’`, `–` and `×`. iOS draws those in a system font until the licensed files are in.
- **Features per venue**: Order, the coupon and Stats are on for all three venues. Does any venue go without one?
- **Venue app names**: assumed "CYNC Minigolf", "PAR Minigolf" and "Tap Ins at the Greenhouse" (from the walkthrough's share text). Confirm for the store listings.
- **Help and Profile**: Join a round and Return balls have a Help and a Profile button in the header, and Pick your ball / Your name a Help button. Where they go still needs to be designed. For now they do nothing.
- **QR contents**: what the receipt's QR holds is not decided. For now the app takes the last run of exactly 4 digits in it, so a bare code and a link with the code both work. Confirm once the receipts are designed.
- **Instruction video**: the Round not started sheet plays a clip (a hand placing a ball in the white circle, 1.3× speed, looping). It is only on the design canvas; there is no video file in the repo. A labelled stand-in holds its place. Supply the file (and add expo-video to play it).
- **Not started header**: the All screens Round not started boards show a Minimise chevron and a More options button; the walkthrough and the In round board show the Your group button and Fix a score (hidden until the round starts). Built as the walkthrough. Which is right?
- **In round vs par**: the walkthrough shows a finished player's vs par for the hole (strokes minus that hole's par) beside their strokes. Built so. Is it meant to be the round's vs par so far?
- **Scores on hole 1**: places count only holes everyone has finished, so until the first hole is done everyone is "1st" with a filled pill (as the walkthrough draws it). Is that wanted, or should no place show until a hole is settled?
- **Hole in one on Scores**: CONTEXT says a flag next to the score shows it; the walkthrough's Scores shows it only as the solid white tile. Built as the walkthrough. Is there meant to be a flag?
- **Skipped hole on Scores**: a hole a ball left with no strokes shows as an empty tile (like a hole not reached). Should it look different (e.g. a dash) so players know to fix it?
- **Fixed-score dot**: Scores (tile) and In round (by the count) show the walkthrough's small dot on any score a phone fixed, for the rest of the round. Should it stay, or only show while fixing?
- **Fix a score, Undo**: "Undo changes on hole N" drops this phone's changes not sent yet. The walkthrough also puts earlier fixes back to the sensor's count, which the game state no longer has once a score is fixed (and it would undo another phone's fix). Is the narrower Undo right, or should the contract keep the sensor's count?
- **Fix a score, the same score fixed on two phones**: a stepper changed here keeps this phone's number when another phone's fix arrives, and Done sends it over the other (last fix wins). Fine, or should the other phone's fix be shown?
- **Fix a score, slow or failed sends**: Done closes at once and the counts come from the game once the fixes come back (instant with the simulator). Over a real network the old count could show for a moment; a turned-down fix shows a toast and the change is lost. Decide with the backend (keep the editor open until confirmed? retry?).
- **Fix a score, live ball before its tee**: a fix on the hole being played counts only once a sensor has seen the ball on it. If the tee sensor missed the live ball and it has no strokes yet, a + there is ignored (the count goes back).
- **9-hole courses on Scores**: the taller 9-hole rows are built but the simulator only has the 18-hole course, so they have not been seen on the phone.
- **Emptied names**: before the round an open seat whose name is cleared gets its colour back; during the round (Your group during the round, as the walkthrough's `Scr_grp`) a field left empty keeps its old name. Built so. Should the two match?
- **Your group open at the round's end**: the walkthrough's move to Results closes the page. Built to wait: Results comes 900 ms after the page is closed (as with Fix a score open), so a name being typed is not lost. Is that right?
- **Coupon prize**: the walkthrough draws a free drink (65%) or a free snack (35%) at random. Built as always the free drink, as CONTEXT says. A prize must be the same on every phone, so if there are to be more, the round's data (the backend) has to say which. Which prizes are there, and who decides?
- **Order your drink**: the coupon's primary button opens Order in the walkthrough, which is M2. For now it does what Keep playing does (the coupon drops into the Order tab, the turn passes).
- **Coupon without Order**: a venue with the coupon but without Order has nowhere to keep or use it. Built so: the coupon moment still plays and the ticket drops towards the nav's centre, and there is no dot. Does such a venue exist (see Features per venue)? If so, how is the coupon used?
- **Ripple colour on Hole in one**: after the phone check no text takes the player's colour, but the two ripples round the hole still do (the walkthrough's). Keep them, or make them white too?
- **Hole in one colours per venue**: the dim behind the coupon (`rgb(7,22,12)` at 80%) and the ticket's ink are the walkthrough's CYNC colours, used for every venue. Should PAR and Tap Ins have their own?
- **Hole in one flag on In round**: the walkthrough marks an aced hole only for VoiceOver ("Hole in one, …" in the row), and that is built. CONTEXT speaks of a flag next to the score (see Hole in one on Scores). Is a visible flag wanted on either screen?
- **A hole in one skipped**: one that comes in on Scores, with Fix a score or Your group open, or with the app in the background never plays, even after you return (CONTEXT: it plays only on the hole view). A skipped first one still gives the coupon (the dot shows). Should it play when you come back instead?
- **The aced ball's next turn**: if the ball that holed in one also has the very next turn (the first ball on the next hole), it fades back in on the tee as the moment ends, without the usual roll. Not designed; fine?
- **Return balls after a relaunch**: the app comes back on Results (the round is still joined) and Home brings Return balls back. Should it come back on Return balls itself?
- **Desk ends the round with balls out**: `roundEnded` means "the balls are in" or "the desk closed the round by hand"; either way Return balls leaves for Join a round, and Results' Home skips it. If the desk can close a round while balls are still out, the contract needs to tell the two apart.
- **Save my round and Share on Results**: the walkthrough's last button is "Save my round"; saving (and Share, shown in the header) is M3. Built: "Home" (the board's post-save label); Share does nothing.
- **Leaderboard field**: where the real numbers come from (the venue's history over 30 days) needs the backend. The simulator makes one up. Is the group meant to be in the field? Built: it is not, so "1st" means fewer strokes than everyone in the field.
- **Ties on the podium**: not designed. Built: tied players share the place number, the block height and the crown; the headline is "Mike and Sam tie!" or "It’s a tie!". Is that right?
- **Leaderboard tooltips**: the walkthrough shows a bar's count on a tap. Not built.
- **"You" on the leaderboard**: built as this phone's claimed ball. With no ball claimed there is no "You". Fine?
- **Leaderboard labels**: two flags' labels are kept apart by an estimated text width (Lexend 600 13 per character), not a measured one. Check that long labels ("You · #1,284") never touch on the phone.

