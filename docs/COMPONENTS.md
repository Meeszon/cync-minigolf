# Components

The parts the M1 screens share. Sizes, timings and motion are in each screen's spec (`docs/screens/*.md`) and in the code; this page only says what exists and where.

- **Reuse before adding.** Look here first; nothing is copied between screens. A part only one screen needs lives with that screen.
- **Tokens.** Every component reads colours, type, radii and motion from the theme (`useTheme()`): shared tokens in `src/theme/colors.ts`, `layout.ts`, `motion.ts`, type styles in `typography.ts`.
- **Measurements one part uses** sit next to it in a `*-layout.ts` (e.g. `sheet/sheet-layout.ts`, `scores/score-grid-layout.ts`, `screens/results/results-layout.ts`).
- **Where things live:** `src/components/<group>/` shared parts; `src/screens/<screen>/` one screen's parts and logic; `src/app/` thin routes that render a screen with props from its `use-<screen>-route` hook; `src/dev/` development tools.

Paths below are under `src/components/` unless they start with `screens/`.

## Screen and navigation

- `Screen`: `screen/screen.tsx`, `ground.tsx`. The venue's gradient ground behind every screen.
- `useScreenSize`, `useScreenInsets`: `screen/use-screen-size.ts` over `theme/screen-size.ts`. The screen against the mini (insets with their floor, `roomY`, `scale`) with `grow` and `spread` (DECISIONS › Screen sizes); `SafeArea` (`screen/safe-area(.web).tsx`) measures the web's insets.
- `LoadingView`: `screen/loading-view.tsx`. The ground while something loads (a route resuming); `mark` adds the venue's mark, as the web page's static splash (`public/index.html`) shows it, which `removePageSplash` (`screen/page-splash.web.ts`) takes away once the app draws; `paintPage` gives the page (overscroll, theme colour, the next load's splash) the ground on show.
- `ErrorView`: `screen/error-view.tsx`. A calm stop on the ground with a Try again; the root layout's `ErrorBoundary` shows it (words in the catalogue's `error`) and reports through `src/monitoring/report-error.ts`.
- `ScreenHeader`: `screen/screen-header.tsx`. Header row: round button each side, title between; title swaps, title-as-switch with a chevron that turns over (`open`), and a page beside's title gliding in sideways (`sideTitle` + `onSide`, Scores).
- `HeaderSwap`: `screen/header-swap.tsx`. Two header buttons in one place, cross-fading. Join, Round, Results.
- `HeaderToggle`: `screen/header-toggle.tsx`. A header round button that stays on (white, ink icon), its colours cross-fading. Scores' vs par.
- `BottomNav`: `nav/bottom-nav.tsx`, `nav/nav-centre.tsx`, `nav/nav-number.tsx`, `nav/nav-motion.ts`, `nav/nav-layout.ts`. The Ring nav, one geometry on every screen (`layout.nav`, grown a little on bigger screens by `useNavLayout`). Order · centre · Stats, with Scores in Stats' place once a round has started (`onScores`), except on Stats itself; bare line icons with a dot under the lit one; the centre is a white ring, with a quieter progress ring round it in a round and after it (holes played), and Join's +, the round's rolling hole number or the finished round's flag; `useBottomNavSpace` for content above the nav, `useNavBottom` for the nav's bottom; `active` (`'order'`, `'stats'`, `'scores'`) lights that tab and makes the centre the way back (`onCentre`). Join, Not started, Round, Scores, HIO, Return balls, Order, Stats.
- `TitleBlock`: `screen/title-block.tsx`. Centred heading with an optional line under it (`titleVariant`; `noLoneWord` keeps a last word off a line of its own). Pick, Name, Group, Group in round, Return balls.
- `Sheet` + `SheetTitle` + `SheetLine`: `sheet/sheet.tsx`. Floating card over a scrim (and over the header); always mounted, built on Reanimated (not @gorhom/bottom-sheet, see DECISIONS). Pulled down with a finger it closes (`use-sheet-motion.ts`, its numbers in `sheetLayout.drag`); an `onClose` that leaves `open` true brings it back. Not started, Group in round, Results, Order. At most the screen − 80 high; `SheetSteps` (`sheet/sheet-steps.tsx`) swaps steps in place, `SheetScroll` scrolls a long one (use it for any list in a sheet: it hands a pull at its top over to the card), `lift` keeps a form above the keyboard (`use-sheet-lift.ts`).
- `SheetStack`, `SheetBox`, `SheetButtons`, `QuietButton` (`sheet/sheet-parts.tsx`) and `ChoiceRow` + `usePickedFade` (`sheet/choice-row.tsx`): a sheet's caps title and parts, its dark list box (scrolls, fading an edge that hides more; `total` stays under the list, `fromEnd` opens it at its end), and a pick-one row (`MarkCircle`, one or two lines, a tick on the one picked); measurements in `sheetPartsLayout`. Order's sheets.
- `MarkCircle`: `mark-circle.tsx`. White circle around an icon or a card's brand mark, a dashed ring while there is nothing yet; 40 unless given a size. `ChoiceRow`, Your order's place and card.
- `HelpSheet` + `useHelpSheet`: `sheet/help-sheet.tsx`. What a header's ? opens: caps label, a few lines, Got it; the words are the catalogue's `help` section, Got it its `common.gotIt`. Join, Pick, Name, Group, Group in round, Order (`screens/order/order-help.tsx` also opens it once a visit), Stats, Return balls (the round's ? opens its `InstructionSheet`).
- `announce`: `announce.ts`, `announce.web.ts`. Has the screen reader say a message (an aria-live region on web, where React Native's call does nothing).
- `focusInPlace`: `focus-in-place.ts`, `focus-in-place.web.ts`. Focuses without the web page scrolling to it (a field in a sheet still sliding in). Order's card form, Stats' course picker.
- `Toast` + `useToast`: `toast.tsx`. Short note above the primary button, read by VoiceOver; with `top` it hangs under the header instead (the round's Reconnecting…). One look for errors and neutral notes: the sheets' lower colour (`colors.card`), a 1 px `cardRing`, the button's shadow, radius 24 (a pill on one line, 44 high), padding 12 × 20, `status` text, at most 300 wide, 16 over the button or nav.
- `LoadFailed`: `load-failed.tsx`. A quiet line and Try again in place of something that did not load. Order's menu, Stats' history, Results' leaderboard.
- `Icon`: `icon.tsx`. The canvas's stroke icons (Order adds `mapPin`, `table`, `receipt`, `cup`; Scores `listOrdered`, `diff`).
- `ScanWindow` + `useCamera`: `camera/scan-window.tsx`, `camera/use-camera.ts`. The camera window with its corner marks, and the camera's permission and on/off. Join, Order's table scanner.
- `ThemedText`: `themed-text.tsx`. Text in a theme type style (`noLoneWord` keeps a last word off a line of its own, as every `SheetLine` does). Grows with the phone's text size to at most 1.2 (`maxFontScale`); a text may set its own cap, and chart axes don't grow.
- `FitLine`: `fit-line.tsx`. One line of text that is drawn smaller when it is wider than its room, never cut (`align` left or centre); `accentRoom` on the text keeps accents on tall capitals whole. The winner's headline, the live label, the scorecards.
- `VenueBadge`: `venue-badge.tsx`. The venue's mark in the round button's circle (`useRoundButtonLook`); a header's top left. Decorative, never a button. Join, Return balls, Stats (single-course venues).

## Buttons and inputs

- `PressableScale`: `buttons/pressable-scale.tsx`. The shared press feedback under every button.
- `PrimaryButton`: `buttons/primary-button.tsx`. White pill; dimmed state still takes a tap so the screen can say what is missing. `labelContent` draws a label driven from outside (Pick your course's scroll-driven cross-fade) while `label` stays what VoiceOver reads.
- `TextButton`: `buttons/text-button.tsx`. Label-only quiet button. HIO, Results.
- `RoundIconButton`: `buttons/round-icon-button.tsx`. 44 px round icon button; `variant="white"` for Fix's Done; `tint` lays an (animated) fill and edge over the look, e.g. mixing between two grounds.
- `Pill`: `pill.tsx`. Small rounded label, filled or clear. Scores.
- `SegmentedTabs`: `segmented-tabs.tsx`. A row of tabs with the sliding white thumb and an ink copy of the labels clipped to it (Order's category tabs, made generic); labels that do not fit get their own widths and scroll sideways (`segment-columns.ts`). Order, Stats.
- `TextField` + `useFieldFocus`: `fields/text-field.tsx`, `fields/use-field-focus.ts`. Text field with focus ring and error shake. Name. `useNameTyping` (`fields/use-name-typing.ts`, `.web.ts`): spread into a name field, drops what a name may not hold but never touches text an input method is still composing. Name, Group, Group in round.
- `CodeBoxes`: `code/code-boxes.tsx`. One box per code digit, with shake and accepted animation. Join.
- `Keypad`: `code/keypad.tsx`. 3 × 4 number pad. Join.
- `ScoreStepper`: `scores/score-stepper.tsx`. − count + for one player; one adjustable VoiceOver control. A count away from `sensed` (what the sensors counted) has the edited line under it; a step back onto `sensed` is a `tap`, every other step a `tick`. Fix.

## Balls and the dial

- `Canvas`: `skia-canvas(.web).tsx`. Every Skia canvas comes from here (lint enforces it); on the web it lets go of its WebGL context while its screen is not the focused one, as Chrome keeps only 16 alive.
- `Ball`: `ball/ball.tsx` (shader, prints, poses and motions alongside in `ball/`). The 3D Skia ball.
- `preloadBallArt` + `BallWarmup`: `ball/ball-art.ts`, `ball/ball-warmup.tsx`. Make the ball art and warm the GPU while Join is up, so Pick your ball never waits.
- Glyph prints: `ball/glyphs.ts` (the initial is `initialOf` in `src/domain`). A putt count or initial printed on a ball in the venue's display font ("0" is the logo).
- `FlatBall`: `ball/flat-ball.tsx`. A still ball at rest, so a 3D ball lands on it without a jump.
- `SeatBall`: `ball/seat-ball.tsx`. A `FlatBall` in its Pick seat: free, taken, picked. Pick.
- `useBallSpin`: `ball/use-ball-spin.ts`, `ball/spin.ts`, `ball/spin-feel.ts` (its haptics and their tuning, `SPIN_FEEL`). A finger spins a ball (its pose's extra turn), with fling and settle to the logo. Your name; the dial runs the same `spin.ts` and `spin-feel.ts` itself.
- `BallDot`: `ball/ball-dot.tsx`. Flat ball circle with the initial, for lists. Round, Scores, Results.
- `CentredGlyph`: `centred-glyph.tsx`. A lone letter or digit exactly centred in every venue's font; never set an initial with a lineHeight (`centredNumberStyle` for two-digit numbers).
- `BallDial`: `dial/ball-dial.tsx`, `dial/dial-motion.ts`. All the round's balls on one canvas; rolls, putt tumbles, and `lend` of a ball to another canvas. With `spinnable`, a finger rolls the ball in the live spot (`dial/use-dial-spin.ts`, `dial/spin-target.tsx`) until the game takes over (`dial/dial-spin.ts`, its tuning `DIAL_SPIN`). Round, HIO.
- Dial layout: `dial/dial-layout.ts`. Slot angles and `planTurn` (balls only ever roll one way round). Round.
- `DialCircle`: `dial/dial-circle.tsx`. The dashed line the balls roll along; `strength` dims it from a shared value. Round, HIO.
- Cup: `ball/cup-shader.ts`, `ball/hole-in-one.ts`. The cup shader and drop timing for a hole in one. HIO.

## Players and scores

- `PlayerRow`: `players/player-row.tsx`. Player card with seat ball, name and tag, or an inline name field. Group, Group in round.
- `Crown`: `crown/crown.tsx`, shape and `crownHeight` in `crown/crown-shape.ts`. The gold crown, with an optional shine. Results, Stats.
- `GroupList` + `useGroupGeometry`: `group/group-list.tsx` (rows: `group/seat-row.tsx`, keyboard lift: `group/use-list-lift.ts`, a bigger phone's room: `group/use-group-room.ts`), `group/group-geometry.ts`, `group/group-layout.ts`. Your group's heading and player rows (a `PlayerRow` each, fields for open seats), the entrance, the keyboard lift, and where your seat is for the ball landing in it (`yourSeatSpot`, `GroupSeat`); words come in as `copy` (`GroupListCopy` in `group/group-rows.ts`, filled from the catalogue's `group` section). Group, Group in round.
- `groupRows` + naming rules: `group/group-rows.ts`. Pure: the rows (yours first), which rows are name fields (`ONBOARDING_NAMING`, `ROUND_NAMING`), what leaving a field sends (`commitName`), where Return jumps (`nextEmptySeat`). Group, Group in round.
- `useGroupNames`: `group/use-group-names.ts`. Names typed in the list stay on the phone until the field is left, then go to every phone; a failed send shows the `unreachable` toast. Group, Group in round.
- `ScoreGrid`: `scores/score-grid.tsx`, `score-tile.tsx`, `score-grid-mask.tsx`, `score-grid-layout.ts`, `heat.ts`. The heat grid of holes × players. Scores, Results.
- `scoresView`: `scores/scores-view.ts`. Pure: the grid's columns and rows from the game state (`cellOf`, `heatOf`); words and vs par come in as `copy` (the catalogue's `scores`). Scores, Results.
- `TicketFace` + `useTicketWidth`: `ticket/ticket-face.tsx`, `ticket/ticket-paper.tsx`, `ticket/ticket-shape.ts`, `ticket/ticket-layout.ts`. The coupon ticket at a `TicketSize` (stub with the cup, name and line in as props, the mark it fills), as wide as the screen less its insets; the words in `src/order/coupon-view.ts`. Order, HIO.

## Masks

- `EdgeFade` + `FadeEdges`: `edge-fade.tsx` (+ `.web.tsx`, a CSS mask from `css-mask.ts` and `edge-fade-stops.ts`). Holds a page's scroll from `top` (the header's bottom, so the header stays put and no row lies under it) to the bottom of its parent, and fades it in over `topFull` (`layout.headerFade`) and out at the bottom. Your order, Stats; Order's menu builds its own mask from `FadeEdges`.

## Motion

- Glide transition: `motion/glide-screen.tsx`, stack options in `app/_layout.tsx`. The push between screens (`useGlideScreen`, `GlideProvider`, `GlideView`). Join stays mounted under the round's screens (Back and leaving go down to it with `dismissTo`).
- Motion helpers: `motion/`. `bezier`, `evenWhenReduced`, `enterFrom`, `EnterView` in a `StillAtFirst` (a part that enters and has others around it: on the web an `entering` leaves the layout), `LeaveView` (any view with `exiting`: on the web it otherwise leaves from where it mounted), `useTimeline`, `useShake`, `useGlideSwap` / `GlideSwapView`, `useSideGlide` / `SideGlideView` (layers side by side: Order's menu and Your order, the hole and Scores), `useFadeSwap` / `FadeSwapView`, `useKeyboardHeight`.
- Swipes: `motion/page-swipe.tsx` (`PageSwipe`, `EdgeBack`, `SidewaysScroll` for a scroller that goes first), `nav/nav-swipe.tsx` (`NavSwipe`, the nav's pages). The content follows the finger; letting go calls the tab's or back button's own handler. A page that stays mounted passes `shown`; a back that only changes the step on the page, the step's number as `step`, with each step's own part in a `SwipedStep` (`motion/swiped-step.tsx`): only the dragged step moves, and it goes on out once the number drops.
- Haptics: `motion/haptics.ts`. `haptics.tick / soft / tap / thud / success / error`, the app's only haptics (DECISIONS › Haptics): at most one per 150 ms (success and error win over a quieter one), silent with the app not in front; `roundHaptics` names the round's on top. `railTick` and `spinHaptic` are the two streams outside the 150 ms rule (the hole rail, the spinning ball). The only importer of `expo-haptics` (ESLint).

## Copy and formats (`src/copy/`, `src/format/`)

- `t` + `useCopy`: `copy/index.ts`. The catalogue in the app's language (`copy/en.ts`, type `Copy`); `t()` in views and plain code, `useCopy()` in components.
- `pluralsOf` + `englishRules`: `copy/plural.ts`. Plurals and ordinals by a language's CLDR rules, `#` for the number.
- `formatMoney` + `formatMoneyOff`: `format/money.ts`. Cents in the venue's currency ("$4.50"; `whole`: "$0"; off: "−$4.50").
- `formatNumber`, `formatCount`, `formatSigned`, `formatSignedDecimal`: `format/numbers.ts`. "1,284"; "12.3k" from 10 000; "−2" / "+4" with a word for 0 ("E", "Par", "0"); "+5.3".
- `formatClockTime`: `format/time.ts`. The local time of day, "7:54 PM".
- `LOCALE`: `format/locale.ts`. The app's language and locale, the one place that says them.

## Navigation (`src/navigation/`)

Cross-screen page state: which page is up, glides between pages, leaving a round.

- `openOrder` / `closeOrder` / `closeOrderToStats` + `useOrderPage`: `order-page.ts`. Whether Order is up (built once, then kept), and whether its Stats tab closed it.
- `useOrderCover`: `use-order-cover.ts`. Opens Order over a screen, whose content glides out and back (`GlideScreen.cover` / `uncover`); takes the screen's way to Stats for Order's Stats tab.
- `setScoresShown` + `useRoundPage`: `round-page.ts`. Scores or the hole in the round, outside the round screen so Order's and Stats' tabs can set it.
- `pageCentre` + `roundOverLabel`: `page-centre.ts`. The nav's centre on a page over a screen (Order, Stats); the flag's label once the round is over (also Return balls).
- `couponLanding`: `coupon-landing.ts`. The coupon ticket lands once per coupon, also across leaving and reopening Order.
- `roundKey`: `round-key.ts`. A fresh round screen per round joined.
- `BackToJoin`: `back-to-join.tsx`. Sends you back down to Join when the round is gone.
- `useLeaveToJoin`: `use-leave-to-join.ts`. Glides on to Join and lets go of the round once the screen is gone. Results, Return balls.
- `RouteState` + `outOfRound`: `route-state.ts`. What a `use-<screen>-route` hook gives its route: back to Join, loading, or the screen's props under its glide.
- `useLeaveOnExit`: `use-leave-on-exit.ts`. Lets go of the round once the screen is gone, when its Back left it. Pick your course, Pick your ball.
- `useOpenStats`: `use-open-stats.ts`. Glides on to Stats, none where the venue has no Stats. Join, Return balls.
- `firstPickRoute` + `pickBallBack`: `course-flow.ts`. Which step comes after Join (Pick your course where the venue has courses), and where Pick your ball's Back goes.

## Screen-only parts

- `screens/join/`: the Join flow: the pure state in `join-view.ts`, its timers and verdicts in `use-join.ts`, the scan ⇄ type motion in `use-join-motion.ts`, the stack's places in `join-layout.ts`.
- `screens/pick-course/`: Pick your course (PAR only, `pick-course-screen.tsx`, route `app/pick-course.tsx`): the islands' pager (`use-course-carousel.ts`, `course-island.tsx`), the grounds' cross-fade (`course-layers.tsx`), the facts tiles (`course-facts.tsx`); the motion maths in the tested `pick-course-view.ts`, sizes in `pick-course-layout.ts`; which step comes after Join is in `navigation/course-flow.ts`. The course data and the picked course are in `src/venue/` (`course.ts`, `course-store.ts`, `app-course.ts`).
- `screens/pick-ball/`: Pick your ball, Your name and Your group as one screen; the pure state in `pick-ball-view.ts`, its steps in `use-pick-ball.ts`, seat layout, seat grid (`seat-grid.tsx`), hero ball (`hero-layer.tsx`, `use-hero-ball.ts`), Your name (`name-block.tsx`, `use-keyboard-lift.ts`), colour ring (`color-ring.tsx`). Your group's words for both screens are the catalogue's `group` section.
- `screens/your-group/`: Your group during the round (`group-round-screen.tsx`); the list, rows and naming are in `components/group/`.
- `screens/round/`: Not started, In round, Scores and Fix a score as one screen (`round-screen.tsx`, words in the catalogue's `round`), by part: `header/` (`RoundHeader`, `InstructionSheet`: the header's ? before the round); `hole/` (hole view, dial runner, `LiveLabel`: who's up, with "Place your ball" while their ball is awaited, or "Who's first?" before the round; the player list on `RankList`: ranked players with a gliding highlight on the active row, edit mode for Fix); `tee/` (`TeeCircle`, `tee-gap.ts`); `fix/` (Fix state, `HoleRail`); `scores/` (Scores layer; Scores shown or not in `navigation/round-page.ts`, so Order's Scores tab can open it). Pure, tested logic in `*-view.ts`, `dial-plan.ts`, `round-layout.ts`.
- `screens/round/hole-in-one/`: `HoleInOneLayer` + `useHoleInOne` and the `Coupon` (the shared `TicketFace` at the moment's size, with the sheen); plan in `moment-plan.ts` (clock, ball, hole) and `moment-overlay.ts` (coupon, title, buttons), what shows in `hole-in-one-view.ts`.
- `screens/results/`: one folder per part: `steps/` (`StepTrack`, `FlyLayer` in `carry.tsx`, the steps, stage and swipe hooks), `podium/` (`PodiumCard`, `PodiumColumn`, `PodiumRest`), `fireworks/` (`Fireworks` and its plan), `race/` (`RaceCard`, `RaceChart`, its marks and plan), `leaderboard/` (`LeaderboardCard`, `LeaderboardFlag`), `scorecard/` (`ScorecardCover`), `header/` (`ResultsHeader`, `CloseResultsSheet`); each part's tested `*-view.ts`; words in the catalogue's `results`.
- `screens/return-balls/`: Return balls; what it says in `return-balls-view.ts`.
- `screens/share/`: Share, over Results (`share-screen.tsx`); what the cards say in `share-view.ts`, the phone's camera, Photos and share sheet in `share-actions.ts`.
  - `CardCarousel` (`card-carousel.tsx`, with `carousel-slide.tsx` and `carousel-dot.tsx`): the swipe carousel, one position for cards and dots; tap a side card, Adjustable for VoiceOver.
  - `Paper`, `PaperHead`, `TotalsList` (`scorecard-paper.tsx`), `PaperGrid` (`paper-grid.tsx`): the paper scorecard and its parts; only the paper is captured.
  - `TotalsCard`, `HolesCard`, `PhotoCard` (`scorecards.tsx`): the three cards.
  - `SaveButton` (`save-button.tsx`): the header's Save to Photos, with the tick once saved.
  - `ShareGlyph` (`share-icons.tsx`): download and swap icons, until they join `Icon`.
- `screens/order/`: Order (`order-screen.tsx`), a layer kept alive over the screens (`OrderLayer` in `app/_layout.tsx`; opened and closed through `src/navigation/`): the menu (`order-menu.tsx`, `order-status.tsx`, `coupon-ticket.tsx` (`CouponTicket`: the shared `TicketFace` at Order's `ticketLayout`), `category-tabs.tsx`, `item-card.tsx`, `item-stepper.tsx`, `order-pill.tsx`), Your order (`your-order.tsx`), the sheets (`order-sheets.tsx`: cards and Add a card, receipt, the tab, Bring it to) and `TableScanner`. Shared within Order: `TickingNumber`, `ShimmerText`, `ItemPicture` (a photo from `assets/order/` by the item's picture key), `useKept`. What it says in the tested `*-view.ts`. The cart, tab and cards are in `src/order/`; the menu and the cards on file come from `OrderService`.
- `screens/stats/`: Stats, titled Leaderboard or the course's name (`stats-screen.tsx`, route `app/stats.tsx`), outside a round and before it starts: `StatsHeader`, `StatNumbers` with `CountUp`, `RankRail` (rows, place marks, stretches that open), `CoursePicker` (the course menu under the title or the course button, multi-course venues; where it opens in the tested `pickerPlace`, `stats-course.ts`); what it shows in the tested `stats-view.ts`, sizes and timings in `stats-layout.ts`. Uses the shared `EdgeFade`. The data is in `src/stats/`: the venue's history from `StatsService` (generated by `fake-stats-service.ts` behind `@/backend`; the ground, header and nav show alone while it loads), this phone's finished rounds (`stats-store.ts`, fed from `round/app-round.ts`) and `courseStats`.

## Dev tools (development builds only)

- `src/dev/dev-tools.tsx`: the one entry (`DevTools`, rendered in `app/_layout.tsx`); a lint rule keeps product files from importing `src/dev/`. Holds the dev panel and dev strip, in their own plain look (`dev-ui.tsx`).
- Simulator: `src/round/simulator/` (`simulator.ts` core, `simulator-round-service.ts` as the app's `RoundService`, `simulator-controls.ts` for the dev tools, `desk-round.ts` for the round that is always open, `create-simulator.ts`).
- Fake data sets: `src/backend/fake-data/` (`demo`, `worst`, `empty`, `one`), picked with `EXPO_PUBLIC_FAKE_DATA` or the dev panel's Fake data row (DECISIONS: Fake data sets for breaking the UI).

## To build

Nothing planned yet; add a line here before building a new shared part.
