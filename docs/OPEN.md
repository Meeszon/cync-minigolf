# Open questions

Each item is either a decision for the designer or something missing. Code that rests on an assumption is marked `// OPEN:` with the item's name.

- **Cap reached**: not designed yet. For now a ball at 9 strokes counts as finished on the hole and the turn moves on. Strokes past 9 are not counted, and a fix is held to 9. What does the screen show?
- **Event order and duplicates**: the contract adds a `seq` to every event, its place in the round's log, set by the round service. The app orders events by it and ignores a repeated `seq`. Confirm with whoever builds the backend.
- **One ball per phone**: for now a phone claims at most one ball, and a claim can't be undone or moved to another ball. Can a player switch balls after picking one, and what does the screen show?
- **Phone identity**: the app makes up a phone id once, keeps it, and sends it when joining. The round service uses it to check claims and names, and to give a relaunched phone its claimed ball back. Confirm with whoever builds the backend.
- **Area font licence**: the files we have are a Blaze Type *trial* (for trials and client presentations only). Buy a professional licence that covers app embedding before any store release.
- **New Kansas licence**: confirm that it allows embedding in an app.
- **Tap Ins logo**: no clean source file. For now the artwork is taken from the App walkthrough.
- **Licensed fonts in EAS builds**: the fonts are gitignored, so cloud builds won't get them. Solve this before the first EAS build (an `.easignore`, or files kept in a private location).
- **Apple Developer account**: needed for TestFlight. Is there one (personal or OWOW)?
- **Area trial glyphs**: the trial files have 87 glyphs and lack `$`, the comma, `’`, `–` and `×`. iOS draws those in a system font until the licensed files are in.
- **Features per venue**: Order, the coupon and Stats are on for all three venues. Does any venue go without one?
- **Venue app names**: assumed "CYNC Minigolf", "PAR Minigolf" and "Tap Ins at the Greenhouse" (from the walkthrough's share text). Confirm for the store listings.
- **Numbers on the ball**: on the In round dial the live ball shows its putt count, and the others the player's initial, printed on the ball in the display font. Skia needs the font file for that; for Tap Ins that is New Kansas, which is licensed and gitignored (see Licensed fonts in EAS builds).
