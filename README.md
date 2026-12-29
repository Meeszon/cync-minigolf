# CYNC Minigolf

The front end of a venue minigolf companion app: guests join a round from the QR on their receipt, follow it live, order food and drinks, and see their results. One Expo codebase, made to ship as an iOS App Clip and a web app. There is no backend yet: rounds, orders and stats are faked behind service interfaces.

## Run the demo

Phone and laptop on the same wifi, Expo Go on the iPhone. Stop any running `npm start` first, then use two terminals:

```sh
npm run demo       # terminal 1: the app in demo mode
npm run receipt    # terminal 2: the receipt and the console
```

1. On the laptop, open the receipt at <http://localhost:8090/> and the console at <http://localhost:8090/console>.
2. Scan the receipt's QR with the iPhone's Camera and tap **Open round**. It opens in Expo Go, on Join with the code typed in.
3. Check that the console no longer says "Phone not connected".
4. Join, pick a ball, and move the ball from the console:

| Key | Does            |
| --- | --------------- |
| ↓   | On the tee      |
| ↑   | Stroke          |
| →   | Holed           |
| ←   | Undo last       |

The other buttons are clicked:

- **Skip to round** goes straight into the round.
- **Autoplay on** plays the round by itself.
- **Finish the round** jumps to Results.
- **Next visitor** wipes the phone and prints a new receipt for the venue (PAR, Tap Ins or Sand Valley) and the number of players (2 to 6) picked above it. Joining a new receipt in demo mode clears the last visitor too, if the phone missed it.

To run the market stand, follow [docs/demo-script.md](docs/demo-script.md).

### If something doesn't work

- **The phone can't reach the laptop:** allow Node through the Windows firewall on private networks, or use the laptop's hotspot. After changing networks, restart both commands.
- **The receipt says Metro isn't running:** start terminal 1. Metro is found on ports 8081–8090; `npm run receipt -- --metro-port <port>` sets it by hand.
- **The dev strip shows on the phone:** that is `npm start`, not `npm run demo`.
- **Errors on the phone:** in demo mode they are in `logs/phone.log`.

## Develop

Needs Node 24 (`.nvmrc`).

```sh
npm install
npm start          # Metro with the dev strip, for Expo Go
npm run web        # the same, opened in the browser
```

`npm run receipt` works beside `npm start` too, to try joining from a receipt.

| Command             | Does                                                       |
| ------------------- | ---------------------------------------------------------- |
| `npm run typecheck` | TypeScript                                                 |
| `npm run lint`      | ESLint                                                     |
| `npm test`          | Jest                                                       |
| `npm run check`     | Typecheck, lint, unused code (knip) and every test         |
| `npm run e2e:web`   | Playwright on the web build                                |
| `npm run sweep`     | A picture and the text of every screen, in `sweep-output/` |

`SWEEP_DATA=worst` (or `empty`, `one`) before the sweep walks the app on that fake data, into `sweep-output/<data>/`. `EXPO_PUBLIC_FAKE_DATA=worst` does the same for `npm start`, `npm run demo` or a build; on the phone, the dev panel's Fake data row switches it.

CI runs the checks, a web export and the Playwright tests on every push.

Tap Ins uses paid fonts that are not in the repo; without them it falls back to free ones. See [assets/fonts/README.md](assets/fonts/README.md).

## Joining from a receipt

- **iPhone:** the QR opens the How it works page in Safari. **Start playing** launches Expo Go, standing in for the App Clip; tapped again on the same page, it opens the web app.
- **Android and other devices:** the same page; **Start playing** goes to Join in the web app.
- **A new receipt is a new round.** Scanning the same receipt again joins the same code.
- **Typing a code:** `1234` always works (CYNC). Otherwise the first digit is the venue (1 CYNC, 2 PAR, 3 Tap Ins, 4 Sand Valley) and the last is the sum of the first three, mod 10: `2125` is PAR.
- **Another venue's code** starts a new visit: the order, tab, coupons and stats are wiped.
- Each phone runs its own fake round, so two phones on one code don't see each other.
- The web app's own QR scanner needs https, so it doesn't work over wifi from the laptop. Use the Camera app.

## Read more

- [AGENTS.md](AGENTS.md): where code goes and the rules it follows
- [GLOSSARY.md](GLOSSARY.md): the domain words
- [docs/DECISIONS.md](docs/DECISIONS.md): what was decided and why
- [docs/OPEN.md](docs/OPEN.md): open questions
- [docs/screens/](docs/screens): each screen's spec
- [docs/COMPONENTS.md](docs/COMPONENTS.md): the shared components
