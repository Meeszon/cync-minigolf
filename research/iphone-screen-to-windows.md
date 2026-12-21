# Showing the iPhone screen live on a Windows laptop

Resolves issue #2. Setup: iPhone 13 mini (Lightning port), the app in Expo Go (maybe a native build later), a Windows 11 laptop, no Mac, a marketplace stand on 21 Jan 2027, and probably a hotspot for the network. Researched 21 Dec 2026.

## Recommendation

**First choice: a cable.** Plug Apple's Lightning Digital AV Adapter into the phone, run HDMI into a USB HDMI capture card, and show the card full screen on the laptop in OBS Studio. This doesn't use the network at all, so a crowded market Wi-Fi or a weak hotspot can't make the picture stutter. It mirrors at up to 1080p, and the adapter has a Lightning port, so the phone can charge all day.

**Fallback: wireless AirPlay with Reflector 4.** Reflector is an AirPlay receiver for Windows that adds an optional iPhone 13 device frame. Put the iPhone and the laptop on the same network: the laptop's own Windows Mobile Hotspot, a travel router, or a second phone's hotspot. Not the demo iPhone's own hotspot, because AirPlay fails when the receiver is connected to the sending phone's hotspot. Install it and test it at home before the day. If you don't want to pay, AirServer's 30-day trial or the open-source UxPlay also work.

Bring both on the day. The cable is the plan, and AirPlay is a few minutes away if the cable or the card fails.

## Options compared

| | Cable (AV adapter + capture card) | Reflector 4 | AirServer | LonelyScreen | UxPlay |
|---|---|---|---|---|---|
| Needs a network | No | Same LAN | Same LAN | Same LAN | Same LAN |
| Works on a hotspot | n/a | Laptop or third-party hotspot, yes. The demo phone's own hotspot, no | Same | Same | Same |
| Picture | Up to 1080p from Lightning phones [3][4] | AirPlay H.264, about 1080p | AirPlay, 1080 x 1920 mirroring [5] | AirPlay | 1920x1080 H.264 by default [7] |
| Lag | Lowest: no Wi-Fi hop. No vendor figure published | Wi-Fi dependent. Roughly 50-200 ms typical for wireless mirroring (vendor estimate) [10] | Same | Same | Same |
| Phone frame | Not built in. Add a PNG frame in OBS | Yes, device frames incl. iPhone 13 [8] | Not advertised [5] | Not advertised [6] | No |
| Cost | Adapter (Apple, about €50-60) + capture card (about €20-30 for a generic USB dongle, more for Elgato) | About $18-20 one-time per computer. 7-day trial [8][9] | €16.99 consumer. 30-day trial, needs internet [5] | Paid, 60-day money back [6] | Free, GPLv3 [7] |
| Reliability at a stand | Highest | Good on a private hotspot, poor on crowded venue Wi-Fi | Same | Same | Same, plus a command-line setup on Windows |

None of the options shows the notch. The mirrored image is the plain screen rectangle. Only Reflector (frames) or an OBS overlay (cable) adds a phone outline.

## Findings

### Windows has no built-in receiver
Windows 11 has no built-in AirPlay receiver, so you need third-party software or a capture card [1]. Apple only documents mirroring to an Apple TV, an AirPlay smart TV or a Mac, and requires the iPhone to be "on the same Wi-Fi network" as the receiver [2].

### Cable: Lightning Digital AV Adapter and a capture card
- Apple says the adapter mirrors "what is displayed on your device screen, including apps, presentations, websites" to HDMI "in up to 1080p HD". The HDMI cable is sold separately [3].
- Elgato's iPhone guide: older Lightning iPhones go through Apple's Lightning Digital AV Adapter "up to 1080p", then HDMI into the capture card's HDMI IN, viewed in OBS Studio or Elgato Studio [4].
- Copy protection: "apps that use copyright protection, such as video streaming services, will not show their content through a capture card" [4]. Elgato's help adds that iOS uses HDCP only for paid video, not apps or games [11]. Our app isn't affected.
- Shape: HDMI is 16:9 and the phone is portrait, so the picture has bars on both sides [4][12]. In OBS, crop and centre it on a branded background with a phone-frame PNG.
- Any UVC (driver-free) USB HDMI capture dongle works with OBS. Elgato cards are the well-documented option [4]. Buy the card before the day and test it with the phone.

### AirPlay receivers on Windows
- **Reflector 4** (Squirrels): Windows-only or universal licence, one licence per computer, 7-day free trial, 30-day money back. About $17.99 Windows / $19.99 universal (sources differ, check the store) [8][9]. Records the screen with voice-over. Its release notes list iPhone 13, 14, 15 and 16 device frames [8].
- **AirServer** (Windows 10/11): Consumer €16.99, Business €32.99, Education €6.99-10.99. 30-day free trial that "requires internet access" [5]. Started today (21 Dec), the trial would just cover 21 Jan, but buying is safer.
- **LonelyScreen**: an AirPlay receiver for Windows and macOS with recording. The price isn't on the home page, 60-day money back [6].
- **UxPlay**: open source (GPLv3), tested on Windows 10/11 x64. Requires the same LAN, mDNS (built in from v1.74), and a Windows Firewall rule for `uxplay.exe` on a Private network profile. It warns about client isolation on guest networks [7]. Free but fiddly. Use it only as a last resort.
- 5KPlayer and LetsView are also free receivers, but we found no primary documentation good enough to rely on.

### Network and hotspots
- AirPlay needs the iPhone and the receiver on one local network [2]. On a Personal Hotspot from the demo iPhone itself, the receiver shows up but connecting fails ("Unable to connect"). When the iPhone is the hotspot, it is the router, not a client on that network [13].
- Windows 11 can be the hotspot itself: Settings > Network & internet > Mobile hotspot, share over Wi-Fi, then join the iPhone to it [14]. It needs a connection to share (Wi-Fi, Ethernet or cellular). Then iPhone and laptop sit on the laptop's private network. That avoids the venue Wi-Fi and its guest-network client isolation, which blocks AirPlay [7].
- Expo Go needs the phone to reach the laptop's Metro dev server anyway. A laptop hotspot covers both. The cable's picture doesn't use the network at all, and a native build needs no dev server.
- Windows Firewall: allow the receiver app and set the hotspot network to Private, or discovery fails [7].

## Checklist for the day
1. Buy and test now: Lightning Digital AV Adapter, an HDMI cable, a USB HDMI capture card, and OBS Studio set to the card full screen (projector view) with the phone-frame overlay.
2. Install Reflector 4 (or AirServer) as the fallback and test it over the laptop's Mobile Hotspot.
3. On the phone: Do Not Disturb on, so notifications don't show up on the big screen. Auto-Lock to Never.

## Sources
1. Microsoft/Apple community answer: Windows 11 has no built-in AirPlay receiver. https://discussions.apple.com/thread/256254834
2. Apple Support, "Use AirPlay to stream video or mirror the screen of your iPhone or iPad". https://support.apple.com/en-us/102661
3. Apple Store, Lightning Digital AV Adapter. https://www.apple.com/shop/product/mw2p3am/a/lightning-digital-av-adapter
4. Elgato, "How to stream or record iPhone gameplay". https://www.elgato.com/us/en/explorer/products/capture/how-to-stream-or-record-iphone-gameplay/
5. AirServer for PC and pricing. https://www.airserver.com/PC · https://www.airserver.com/Buy/PC
6. LonelyScreen. https://www.lonelyscreen.com/
7. UxPlay README. https://github.com/FDH2/UxPlay
8. Reflector 4 download, licences and Windows release notes (device frames). https://www.airsquirrels.com/reflector/download · https://www.airsquirrels.com/reflector/release-notes/windows
9. Reflector 4 trial and comparison page (price). https://www.airsquirrels.com/reflector/try · https://www.airsquirrels.com/reflector/resources/reflector-vs-airserver
10. AirDroid, wired vs wireless mirroring (vendor latency estimate). https://www.airdroid.com/screen-mirror/wired-vs-wireless-screen-mirroring
11. Elgato Help, Game Capture HD and iOS devices (HDCP). https://help.elgato.com/hc/en-us/articles/360028229911-Elgato-Game-Capture-HD-can-capture-from-an-iPad-iPhone-or-iPod-touch
12. Apple Community, AV adapter mirroring leaves borders on a 16:9 screen. https://discussions.apple.com/thread/254707697
13. Apple Developer Forums, AirPlay fails when the receiver is on the iPhone's Personal Hotspot. https://developer.apple.com/forums/thread/845349
14. Microsoft Support, "Use your Windows PC as a mobile hotspot". https://support.microsoft.com/en-us/windows/use-your-windows-pc-as-a-mobile-hotspot-c89b0fad-72d5-41e8-f7ea-406ad9036b85
