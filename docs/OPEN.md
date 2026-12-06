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
- **Help and Profile**: Join a round has a Help and a Profile button in the header, and Pick your ball / Your name a Help button. Where they go still needs to be designed. For now they do nothing.
- **QR contents**: what the receipt's QR holds is not decided. For now the app takes the last run of exactly 4 digits in it, so a bare code and a link with the code both work. Confirm once the receipts are designed.
- **Instruction video**: the Round not started sheet plays a clip (a hand placing a ball in the white circle, 1.3× speed, looping). It is only on the design canvas; there is no video file in the repo. A labelled stand-in holds its place. Supply the file (and add expo-video to play it).
- **Not started header**: the All screens Round not started boards show a Minimise chevron and a More options button; the walkthrough and the In round board show the Your group button and Fix a score (hidden until the round starts). Built as the walkthrough. Which is right?
- **In round vs par**: the walkthrough shows a finished player's vs par for the hole (strokes minus that hole's par) beside their strokes. Built so. Is it meant to be the round's vs par so far?
- **Hole in one on In round**: the moment (the hole opens, "Hole in one!", the coupon) is plan step 4.9. Until then a labelled note says it happened, and the turn passes as usual.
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
