# cync-minigolf
Auto scoring minigolf - User Interface / Front-end

## Test the guest flow on a phone

1. `npm start`, with Expo Go on the iPhone and the phone on the same wifi as the laptop.
2. `npm run receipt` in a second terminal, and open the receipt URL it prints on the laptop.
3. Scan the receipt's QR with the iPhone Camera and tap Open: Expo Go opens Join with the round code typed in.

- Windows may ask to allow Node through the firewall: allow it on private networks.
- The web app's own scanner needs https, so it does not work over the LAN; the Camera app is the real flow anyway.
- Each phone runs its own fake round. The fake round accepts only the desk code (`EXPO_PUBLIC_SIM_JOIN_CODE`, default 1234); print another code on the receipt to test a wrong code.
