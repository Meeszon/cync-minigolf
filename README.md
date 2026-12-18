# cync-minigolf
Auto scoring minigolf - User Interface / Front-end

## Test the guest flow on a phone

1. `npm start`, with Expo Go on the iPhone and the phone on the same wifi as the laptop.
2. `npm run receipt` in a second terminal, and open the receipt URL it prints on the laptop.
3. Scan the receipt's QR with the iPhone Camera and tap Open: Expo Go opens Join with the round code typed in.

- Windows may ask to allow Node through the firewall: allow it on private networks.
- The web app's own scanner needs https, so it does not work over the LAN; the Camera app is the real flow anyway.
- Every receipt is a new round: the bare receipt URL (or New receipt) prints a fresh code, and scanning the same receipt again joins the same round.
- The fake backend opens a round for the desk code (`EXPO_PUBLIC_SIM_JOIN_CODE`, default 1234) and for any code whose last digit is the sum of the first three mod 10; type a code that fails the check to test the wrong-code shake. Each phone still runs its own fake round.
- Metro's port (8081–8090) is found automatically; `npm run receipt -- --metro-port <port>` overrides it. If Metro isn't running, the receipt says so.
