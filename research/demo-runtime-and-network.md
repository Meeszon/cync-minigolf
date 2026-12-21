# Running the demo off Metro's dev mode, and the network at the market

Issue #4. Researched 21 Dec 2026 for the marketplace demo on 21 Jan 2027: the owner's iPhone 13 mini runs the app, a Windows laptop runs a "demo console" that sends events to the phone over the local network, and the phone's screen is streamed to the laptop. Project: Expo SDK 58 (`expo ~58.1.1`, React Native 0.88), today run in Expo Go from Metro (`npm start`), with `scripts/receipt.mjs` serving the receipt QR on the laptop.

## Recommendation

1. **Run a release-mode build with the JS inside it, not Metro.** Make an iOS build with EAS Build (the cloud: the laptop is Windows, and a local iOS build needs a Mac), `updates.enabled: false` or no `expo-updates`, the demo's `EXPO_PUBLIC_*` settings baked in, installed on the iPhone by internal distribution (ad hoc, the phone's UDID registered). It starts with no laptop and no internet, has no red screens and runs at production speed. It must be the full app, not the App Clip: **App Clips can't make local network connections at all**, so the console could never reach one. Add `NSLocalNetworkUsageDescription` to `ios.infoPlist`, and open the app once at home on the demo network so the Local Network prompt is answered before the stand.
2. **Network: the laptop's own Windows Mobile Hotspot** (or the iPhone's Personal Hotspot with the laptop joined to it), never the market's Wi-Fi. Both are networks you control, with no client isolation; the phone reaches the laptop directly. Allow Node through Windows Firewall for that network, and rehearse with the laptop's internet off.
3. **Fallback: the web build served from the laptop, opened in Safari on the phone.** Safari is exempt from Local Network privacy, it needs no build, no Apple account and no internet, and the console reaches it the same way. Second fallback: Metro with `--no-dev --minify` in Expo Go, which keeps the old setup but needs the laptop, Expo sign-in on both sides and an Expo Go that matches SDK 58.

The demo console reaching the phone is the hard part, not the app: it needs the phone and laptop to see each other, which a hotspot guarantees and venue Wi-Fi often doesn't. If even that fails, the app still runs on its built-in simulator (the demo plays itself), only without the console.

## Comparison

| Option | Needs the laptop to run? | Works on a hotspot with no internet? | Phone can reach a server on the laptop (console)? | On a network that isolates clients |
| --- | --- | --- | --- | --- |
| Expo Go + Metro, dev mode (today) | Yes: JS comes from Metro | Unproven: Expo Go on iOS now needs the CLI and the app signed in to the same Expo account; whether that check works offline is not documented | Yes (Expo Go already talks to the laptop) | Nothing loads: Metro unreachable. A tunnel works around it only with internet, and the console would need its own relay |
| Expo Go + Metro, `--no-dev --minify` | Yes | Same sign-in risk | Yes | Same as above |
| EAS Update in Expo Go | No after the first download (in principle) | No for the first load (downloads from Expo's servers) | Yes | App loads if downloaded earlier; console fails |
| EAS Update in a development build | No after download | First load needs internet | Yes, with `NSLocalNetworkUsageDescription` | Console fails |
| Release build, embedded JS (recommended) | No | Yes: needs nothing at all | Yes, with `NSLocalNetworkUsageDescription` and the prompt allowed | App runs; console fails |
| Web build served from the laptop, Safari (fallback) | Yes: the laptop serves the page | Yes | Yes, and no Local Network prompt (Safari is exempt) | Nothing loads |

Notes on the rows:

- **Dev vs production mode.** Expo: "Your app runs slower in development mode"; `npx expo start --no-dev --minify` "runs the JavaScript of your app in production mode" and minifies it ([development mode](https://docs.expo.dev/workflow/development-mode/)). It removes dev warnings and red boxes but still loads everything from Metro, so every network concern stays.
- **Expo Go sign-in.** "Expo Go users are now required to be logged in to both the Expo CLI running in your terminal and the Expo Go app ... the same account" ([changelog](https://expo.dev/changelog/expo-go-57-login)); it applies to physical iOS devices and projects served from a dev server, not to published updates or development builds ([troubleshooting](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/)). The docs don't say whether the CLI can resolve the account offline (`expo start --offline` "will prevent the CLI from making network requests", [Expo CLI](https://docs.expo.dev/more/expo-cli/)). Treat it as a risk to test, not a given.
- **Expo Go availability.** Expo Go supports one SDK at a time; SDK 58's store release was "within a few weeks" of the SDK launch ([SDK 58](https://expo.dev/changelog/sdk-58)), and recent iOS versions have shipped late or via TestFlight / `eas go` ([May 2026](https://expo.dev/changelog/expo-go-and-app-store-may-2026), [SDK 56](https://expo.dev/blog/upgrading-to-sdk-56)). An Expo Go update in the weeks before the demo could break the setup; a build of your own doesn't change under you.
- **EAS Update in Expo Go.** "Updates published with the `runtimeVersion` field can't be loaded in Expo Go. Instead, you should use expo-dev-client" ([build/updates](https://docs.expo.dev/build/updates/)), and since May 2026 Expo Go loads only updates of projects you own ([changelog](https://expo.dev/changelog/expo-go-loading-changes-may-2026)). Not worth it: it adds an internet dependency and the Expo Go risks above.
- **Development build.** "Your own version of Expo Go" with `expo-dev-client`; no Expo Go sign-in ([introduction](https://docs.expo.dev/develop/development-builds/introduction/), [changelog](https://expo.dev/changelog/expo-go-57-login)). It still runs dev mode from Metro unless loading an update, so it only helps if the plan is to move off Expo Go anyway (DECISIONS: "Move to an EAS dev build when something needs one"). A local `expo run:ios` needs a Mac; from Windows it is EAS Build in the cloud.
- **Release build.** With `updates.enabled` false, "the embedded update is loaded" ([expo-updates](https://docs.expo.dev/versions/latest/sdk/updates/)), so the build needs no server. Internal distribution uses ad hoc provisioning: a paid Apple Developer account and the device's UDID registered before the build (`eas device:create`) ([internal distribution](https://docs.expo.dev/build/internal-distribution/)). Installing needs internet once, at home. Build at least a week early: `EXPO_PUBLIC_*` values (SIM_SPEED, SIM_SEED, the console's address) are fixed at build time, so a change means a rebuild.

## Apple Local Network privacy

From [TN3179](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy):

- "Outgoing traffic to a local network address requires local network access", checked "deep in the networking stack", so it applies to every API, `fetch` and WebSockets in React Native included. A local network is one on a broadcast-capable interface (Wi-Fi, Ethernet), so a hotspot counts.
- The first such connection shows the Local Network alert; "it may deny the operation immediately, before the user has responded", so the console client must retry. If denied, the user re-enables it in Settings > Privacy & Security > Local Network. Add the `NSLocalNetworkUsageDescription` property to `Info.plist`.
- "App Clips can't perform local network operations." The console cannot drive the App Clip, whatever the network.
- "Traffic originating from WKWebView, SFSafariViewController, and Safari doesn't require local network access." This is what makes the web fallback prompt-free.
- Bonjour discovery needs `NSBonjourServices` and multicast needs a special entitlement: give the console a fixed address instead (the Windows hotspot host is normally `192.168.137.1`; verify on the laptop with `ipconfig`) or let the phone open a link/QR that carries it, as `receipt.mjs` already does for Metro.

## The network at the market

- **Venue / market Wi-Fi.** Guest networks commonly isolate clients (devices can reach the internet but not each other). Then the phone can't reach Metro, the web server or the console; no fix on our side short of a tunnel through the internet. Don't depend on it.
- **Windows Mobile Hotspot.** Shares "a Wi-Fi, Ethernet, or cellular data connection" over Wi-Fi ([Microsoft](https://support.microsoft.com/en-us/windows/use-your-windows-pc-as-a-mobile-hotspot-c89b0fad-72d5-41e8-f7ea-406ad9036b85)). The laptop is the hotspot's gateway, so a connected phone always reaches it; there's no client isolation between a client and the host. Microsoft does not document whether it can be switched on with no upstream connection; in practice it wants one to share. Test with the laptop's own internet off; if it refuses, give the laptop any upstream (the iPhone's hotspot over USB, a phone tether, the venue Wi-Fi as uplink only). The hotspot network may be classed Public in Windows Firewall: allow Node on it (both Metro/web server and the console port).
- **iPhone Personal Hotspot.** Needs a carrier that supports it and Cellular Data on ([Apple](https://support.apple.com/en-us/111785)); it works without data actually flowing. The laptop joins the phone's network; the phone's apps reach the laptop's address on it (a local network, so the Local Network prompt applies). Turn on Maximize Compatibility if the laptop can't see it. Downside: the hotspot can drop when the phone locks or idles with no client traffic, and it uses the demo phone's battery.
- **Screen streaming.** Stream over USB, not the network, so the hotspot carries only the console's events and a crowded market's 2.4 GHz band matters less. (Wireless AirPlay-style mirroring relies on multicast discovery, which isolated networks block.)

## Rehearsal checklist

1. Laptop internet off, hotspot on, phone joined: the app launches and plays (simulator), the console reaches it, the stream runs.
2. Laptop asleep or unplugged mid-demo: the app keeps running.
3. Reinstall once to see the Local Network prompt and confirm the console client retries after "Allow".
4. Fallback drill: open the laptop's web build in Safari on the same hotspot.
