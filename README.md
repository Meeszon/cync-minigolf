# cync-minigolf
Auto scoring minigolf - User Interface / Front-end

## Test the guest flow on a phone

1. `npm start`, with Expo Go on the iPhone and the phone on the same wifi as the laptop.
2. `npm run receipt` in a second terminal, and open the receipt URL it prints on the laptop.
3. Scan the receipt's QR with the iPhone Camera: Safari opens the round's page in the web app (`/j/<code>`). Open round launches Expo Go, standing in for the App Clip, on Join with the code typed in; Continue in browser goes on in the web app. On Android (or any phone that isn't an iPhone or iPad) the link goes straight to Join in the browser.

- Windows may ask to allow Node through the firewall: allow it on private networks.
- The web app's own scanner needs https, so it does not work over the LAN; the Camera app is the real flow anyway.
- Every receipt is a new round: the bare receipt URL (or New receipt) prints a fresh code, and scanning the same receipt again joins the same round.
- The fake backend opens a round for the desk code (`EXPO_PUBLIC_SIM_JOIN_CODE`, default 1234) and for any code whose last digit is the sum of the first three mod 10; type a code that fails the check to test the wrong-code shake. Each phone still runs its own fake round.
- In a release build Open round uses `EXPO_PUBLIC_APP_CLIP_URL` (the App Clip's invocation link, `{code}` for the round code); unset, it opens the page's own link.
- Metro's port (8081–8090) is found automatically; `npm run receipt -- --metro-port <port>` overrides it. If Metro isn't running, the receipt says so.
