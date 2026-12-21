# A real App Clip opened from the receipt QR without the App Store

Issue #3. Researched 21 Dec 2026 for the demo on 21 Jan 2027: the owner's iPhone 13 mini, a Windows laptop (no Mac, EAS cloud builds allowed), a demo console on the laptop that drives the app's simulator. Project: Expo SDK 58 (`expo ~58.1.1`, React Native 0.88), no `eas.json` and no iOS `bundleIdentifier` yet, the whole app in the App Clip, iOS 17+ (DECISIONS: Platforms; How a receipt QR opens the round).

## Verdict

**Yes, a real App Clip can open from a QR on the owner's own iPhone without an App Store release**, through an App Clip *local experience* registered in the phone's Developer settings. It needs the paid Apple Developer Program, a TestFlight build made with EAS, and a domain serving an `apple-app-site-association` file. Without a Mac, the cheapest reliable route is below. About 3 to 5 working days, plus the Apple account's enrolment wait; doable before 21 Jan 2027 if the account is started this week.

**But the demo console cannot drive it over the local network:** "App Clips can't perform local network operations" ([TN3179](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy)). With the App Clip, the console must sit behind a public address (a tunnel such as a Cloudflare quick tunnel or ngrok, or a small cloud relay) and the phone needs internet at the stand. If the console has to work offline on a hotspot, demo the full app instead (see issue #4's research, `research/demo-runtime-and-network`) and show the App Clip card separately.

## The cheapest route (no Mac)

1. **Apple Developer Program** ($99/year). Needed for everything below: TestFlight, App Store Connect, ad hoc signing, the App Clip's App ID. An individual enrolment is the quick one; an organisation (OWOW) needs a D-U-N-S number first and can take longer (OPEN: Apple Developer account).
2. **Bundle ids and App IDs.** Set `ios.bundleIdentifier` in `app.json` (e.g. `com.<org>.minigolf`). The clip is `<bundleId>.Clip`. "You must register a new App ID for the App Clip ... select the App Clip type, the main app as the Parent App ID" ([react-native-app-clip README](https://github.com/bndkt/react-native-app-clip)); EAS can also create these when it generates credentials.
3. **The App Clip target: `react-native-app-clip`** (v0.10.0, Nov 2026, commits up to 15 Dec 2026). A config plugin: on prebuild it adds the Clip target, a Podfile target that autolinks the same native modules (`excludedPackages` to drop some), the entitlements `com.apple.developer.parent-application-identifiers` and `com.apple.developer.on-demand-install-capable`, copies `ios.associatedDomains` into the clip, and declares the clip in `extra.eas.build.experimental.ios.appExtensions` so EAS generates its credentials ([plugin source](https://github.com/bndkt/react-native-app-clip/tree/main/plugin/src), [EAS app extensions](https://docs.expo.dev/build-reference/app-extensions/)). Options used here: `deploymentTarget: "17.0"`. The same JS runs in both; `isClip()` tells them apart. Alternative: `@bacons/apple-targets` (v5.0.0), more general, more hand work.
4. **Associated domain.** Add `ios.associatedDomains: ["appclips:<host>"]` and serve `https://<host>/.well-known/apple-app-site-association` with `{"appclips":{"apps":["<TEAMID>.<bundleId>.Clip"]}}`. A local experience alone doesn't need it ("you don't need to ... associate the App Clip with your website to launch a local experience from App Clip Codes, QR codes, or NFC tags"), but TestFlight does: "Unlike local experiences, creating an App Clip experience for testers in TestFlight requires you to associate your App Clip with your website" ([Testing the launch experience](https://developer.apple.com/documentation/appclip/testing-the-launch-experience-of-your-app-clip)). Any free static host works; it is the same host the receipt links need (OPEN: Web host for receipt links).
5. **Fonts in the cloud build.** EAS uploads what `.gitignore` allows unless a `.easignore` exists, which then replaces it; list the licensed fonts with a `!` prefix last ([.easignore](https://docs.expo.dev/build-reference/easignore/)). Check with `eas build:inspect --stage archive`. This resolves OPEN: Licensed fonts in EAS builds for the demo; the Area licence question stays (the build goes to Apple's servers, which is not a store release).
6. **Build and upload.** `eas.json` with a production profile, `eas build -p ios --profile production`, then `eas submit -p ios` to App Store Connect. Both run from Windows. Internal testers (members of the App Store Connect team) get builds without Beta App Review.
7. **TestFlight App Clip experience.** On the build in App Store Connect, add an App Clip invocation URL for testers (up to three) ([App Store Connect help](https://developer.apple.com/help/app-store-connect/test-a-beta-version/test-an-app-clip-experience)). On the phone, open TestFlight and launch the App Clip from that experience once: "testers must launch the App Clip from an App Clip experience you configure for testing in App Store Connect at least once to ensure that the App Clip is cached on the device" ([Testing the launch experience](https://developer.apple.com/documentation/appclip/testing-the-launch-experience-of-your-app-clip)). Keep the full app off the demo phone: with it installed, an invocation can open the app instead of the clip (not verified for local experiences).
8. **Developer settings on the phone.** Local Experiences lives in Settings > Developer, which appears only with Developer Mode on ([Enabling Developer Mode](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device)). Apple shows the toggle after pairing with a Mac; without one, installing any ad hoc build (EAS internal distribution, the phone's UDID registered with `eas device:create`) and opening it brings up the prompt ([Expo: iOS Developer Mode](https://docs.expo.dev/guides/ios-developer-mode/)). An internal-distribution build of this app does it; delete it afterwards (see the line above). Not tried: whether the clip embedded in that ad hoc build is enough on its own, which would skip TestFlight and the domain.
9. **Register the local experience.** Settings > Developer > Local Experiences > Register Local Experience: the URL prefix (e.g. `https://<host>/j/`), the clip's bundle id, title, subtitle, Open, a header photo. "Local experiences only launch an App Clip that's signed for Development, Ad Hoc, or TestFlight distribution" ([Testing the launch experience](https://developer.apple.com/documentation/appclip/testing-the-launch-experience-of-your-app-clip)).
10. **The QR.** The receipt QR's link must start with that prefix. The Camera then shows the real App Clip card, and Open launches the clip with the full link, so the round code comes along. A tap on a link in Safari does not count: Smart App Banners and the Safari card need a released app, so the receipt page's Start playing stays without a clip link for the demo (OPEN: App Clip link from the landing page).

Rehearse the day before: one developer reports a TestFlight clip's local experience working "for a while, then seems to expire" ([forum thread](https://developer.apple.com/forums/thread/792199), no Apple answer). If the card stops appearing, launch the clip from TestFlight once more.

## Size limits (iOS 17+)

| Minimum deployment target | Maximum uncompressed App Clip, after thinning |
| --- | --- |
| Earlier than iOS 16 | 10 MB |
| iOS 16 | 15 MB |
| iOS 17 and later | 100 MB, only if the clip supports digital invocations only (website, Spotlight), not QR, NFC or App Clip Codes, and not iOS 16 or earlier |

From [App Store Connect: Maximum build file sizes](https://developer.apple.com/help/app-store-connect/reference/maximum-build-file-sizes/). Apple's guide adds a 25 MB row for "iOS 27.3 and later" and: "you can use the App Clip demo link that App Store Connect generates to use the 100 MB size limit and support physical invocations from App Clip Codes, NFC tags, and QR codes" ([Choosing the right functionality](https://developer.apple.com/documentation/appclip/choosing-the-right-functionality-for-your-app-clip)).

For the demo: upload validation goes by the deployment target, so an iOS 17 clip up to 100 MB passes TestFlight; the digital-only rule is a store rule. A local experience QR is a developer test and is not checked against it. For the store this matches DECISIONS (Web first, the App Clip as the iPhone upgrade): over 15 MB, a guest's receipt QR lands on the web page first. Expect the clip at a few tens of MB with Skia, Reanimated and Hermes; measure it in TestFlight's build size or an app-thinning report.

## Expo Go and the libraries

- "App Clips can not be tested with Expo Go or expo-dev-client" ([react-native-app-clip README](https://github.com/bndkt/react-native-app-clip)). The clip is a release build; the JS is embedded.
- No library in `package.json` is Expo Go-only: every native module (Skia, Reanimated, Worklets, Gesture Handler, camera, image picker, media library, view-shot, haptics) is linked into the clip by the plugin's Podfile target. Cost is size, not compatibility.
- App Clip runtime limits ([Choosing the right functionality](https://developer.apple.com/documentation/appclip/choosing-the-right-functionality-for-your-app-clip)): no background activity, no low-level sockets (use `URLSession` or Network framework, which `fetch` and React Native's WebSocket sit on), no Face ID, no tracking, When In Use location resets daily. Photos, camera and haptics are available. The app's needs fit.
- Check on device: the invocation URL reaches the app as an `NSUserActivity`, not a cold-start URL; with Expo Router it should come in through `Linking`, but verify the clip opens on `/j/<code>`.
- The simulator's dev controls are `__DEV__` only and a TestFlight build is release. Whatever the console drives must ship in that build (e.g. a demo build profile with `EXPO_PUBLIC_*` flags), not through `src/dev/`.

## The demo console and the network

- "App Clips can't perform local network operations." The checks run "deep in the networking stack, and thus they apply to all networking APIs", `URLSession` included ([TN3179](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy)). `NSLocalNetworkUsageDescription` does not help a clip, and a `.local` name or a 192.168.x.x address both fail.
- Workable: the console's server behind a public HTTPS/WSS address (tunnel or cloud relay). The clip talks to a public IP, so local network privacy doesn't apply. Costs: internet on the phone and the laptop at the stand, a URL fixed at build time (`EXPO_PUBLIC_*`) or one stable tunnel host.
- If the market's internet is unreliable, the App Clip and a live console don't go together. Then: the full app (internal distribution) for the driven demo, the clip for the "scan the receipt" moment.

## Effort

| Step | Estimate |
| --- | --- |
| Apple Developer enrolment | Owner; individual usually days, organisation longer (D-U-N-S) |
| `bundleIdentifier`, `eas.json`, `react-native-app-clip`, `.easignore`, AASA on a host | 1 day |
| First EAS build, fixing what the clip target breaks (pods, entitlements, linking) | 1 to 2 days |
| Submit, TestFlight experience, ad hoc build for Developer Mode, local experience, QR | half a day |
| Console via tunnel or relay, a release build with the demo flags | 1 day |
| Rehearsal on the phone | half a day |

About 3 to 5 working days once the account exists. Risks: account enrolment over the holidays, a plugin issue with SDK 58 / RN 0.88 (the plugin's latest fixes are recent, so it tracks current Expo), and the local experience cache expiring.
