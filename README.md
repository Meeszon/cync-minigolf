# cync-minigolf
Auto scoring minigolf - User Interface / Front-end

## Test the guest flow on a phone

1. `npm start`, with Expo Go on the iPhone and the phone on the same wifi as the laptop.
2. `npm run receipt` in a second terminal, and open the receipt URL it prints on the laptop.
3. Scan the receipt's QR with the iPhone Camera: Safari opens the receipt link page (`http://<lan>:8090/j/<code>`, served by `npm run receipt` from `public/join-link.html`). Open round launches Expo Go, standing in for the App Clip, on Join with the code typed in; Continue in browser opens the web app on Metro (`/join/<code>`) on Join with the code typed in. On Android (or any phone that isn't an iPhone or iPad) the link goes straight to Join in the web app.

- Windows may ask to allow Node through the firewall: allow it on private networks.
- The web app's own scanner needs https, so it does not work over the LAN; the Camera app is the real flow anyway.
- Every receipt is a new round: the bare receipt URL (or New receipt) prints a fresh code, and scanning the same receipt again joins the same round.
- The fake backend opens a round for the desk code (`EXPO_PUBLIC_SIM_JOIN_CODE`, default 1234) and for any code whose last digit is the sum of the first three mod 10. The first digit names the venue (1 CYNC, 2 PAR, 3 Tap Ins, 4 Sand Valley) and the app wears it on joining; a code that fails the check or starts with another digit shakes as a wrong code. A code from another venue than the phone's visit starts a new visit (round, Order, tab, coupon and Stats wiped). Each phone still runs its own fake round.
- The receipt server fills the page's `app-clip-url` and `web-app` metas with Expo Go and the web app on Metro; a real host serves the file as it is (docs/OPEN.md › Web host for receipt links). The page's ground is the default (Fern) in development: it sits on another port than the web app, so it can't read the ground the app last showed.
- Metro's port (8081–8090) is found automatically; `npm run receipt -- --metro-port <port>` overrides it. If Metro isn't running, the receipt says so.
