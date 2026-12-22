# AGENTS.md

The front end of a venue minigolf companion app: guests join a round from a receipt QR, follow the round live, order food and drinks, and see results. It ships as an **iOS App Clip** (the whole app, iOS 17+) and a **web app** (Expo web) from one Expo codebase. This is the production front end; the backend is not built yet and sits behind service interfaces.

## Read first

- `GLOSSARY.md`: the domain words (round, hole, ball, turn, fix, coupon). Use them in code.
- `docs/DECISIONS.md`: what was decided and why. Don't re-decide; add a dated entry when something changes.
- `docs/screens/<screen>.md`: each screen's spec (measurements, motion, copy). Spec prose lives there, never in code.
- `docs/OPEN.md`: open questions. Code resting on one is marked `// OPEN: <entry name>`.
- `docs/COMPONENTS.md`: one line per shared component.

## Commands

`npm run typecheck` · `npm run lint` · `npm test` · `npm start` (Expo Go) · `npm run demo` (Metro in demo mode, with `npm run receipt` for the receipt and `/console`) · `npm run web` · `npm run check` (typecheck, lint, knip and every test) · `npm run e2e:web` (Playwright: the web build on a phone-sized Chrome; CI only, not in `check`) · `npm run sweep` (local only, ~13 min: the web build at five phone sizes and two venues, a small JPEG and a rendered-text `.txt` per screen in `sweep-output/`; read `index.txt` and the `.txt` files before any image; narrow with `SWEEP_SIZES=375x667 SWEEP_VENUES=par SWEEP_SCREENS=order`)

A commit runs prettier and eslint on the staged files only; CI (GitHub) runs typecheck, knip, every test and a web export. Locally, run what your change touches (`npx jest --maxWorkers=2 --findRelatedTests <files>`); a hook (`.claude/settings.json`) refuses whole-suite runs, which take most of the laptop beside Metro and other agents. Don't start Metro, a browser or `npm ci` unless the task needs them.

In a worktree under `.claude/worktrees/`, `npm run worktree -- setup` links the main checkout's `node_modules` (no `npm ci`) and copies its ignored web assets (Skia's wasm, the licensed fonts); from the main checkout, `npm run worktree -- clean <name>` (or `--all`) stops its processes, removes it and deletes its branch once on main.

## Where things go

- `src/app/`: expo-router routes only. A route renders its screen with props from a `use-<screen>-route` hook; no logic, effects or timers in routes.
- `src/screens/<screen>/`: everything only that screen uses. Past ~25 files, split into sub-folders by part (`menu/`, `sheets/`, …).
- `src/components/`: parts used by two or more screens. Generic: no screen names, screen-specific props or copy (a screen's words come in as props; generic words such as Help or Close come from `@/copy`).
- `src/navigation/`: cross-screen page state (which page is up, glides between pages, leaving a round).
- `src/domain/`: pure game rules (events → game state). No React, React Native, theme, components or stores.
- `src/round/`, `src/order/`, `src/stats/`: data and services per feature. Each fake (simulator, fake checkout, generated history) sits behind the feature's service interface; screens never import a fake directly.
- `src/backend/`: the one seam that picks each service (fake now, the real backend via `EXPO_PUBLIC_BACKEND`). Product code reaches services only through it (lint enforces this).
- `src/theme/`: shared tokens (colours, type, spacing, motion). A measurement only one screen uses lives in that screen's `*-layout.ts`.
- `src/venue/`: per-venue brand, rules and features.
- `src/copy/`: the copy catalogue (`en.ts`, typed; a new language is a file typed `Copy`), read through `t()` in views and `useCopy()` in components. `src/format/`: money, numbers, vs par and times in the app's locale (`format/locale.ts`) and the venue's currency.
- `src/dev/`: dev panel, simulator controls and demo mode (`demo/`, the laptop console's link); the strip and panel `__DEV__` only, demo mode by its own flag (`EXPO_PUBLIC_DEMO`, `npm run demo`). Product code never imports it (lint enforces this). In demo mode the phone's console and uncaught errors land in `logs/phone.log` while `npm run receipt` runs (the run before in `logs/phone.prev.log`): read it there instead of asking for Metro logs.

## Rules

- **Screens never import other screens.** Shared code moves to `components/` (or `domain/` for logic), never copied. Rule of two: one user stays local, the second user moves it.
- **Same file roles in every screen:** `<x>-screen.tsx` (the view), `<x>-view.ts` (pure state → what to show, unit-tested), `<x>-layout.ts` (measurements), `<x>-copy.ts` or the copy catalogue (words), `use-<x>-*.ts` (hooks).
- **Logic is pure and tested;** components stay thin. Test behaviour through roles and labels, not styles or test IDs.
- **Every user-facing string** goes through the copy catalogue; money, numbers and dates through the locale formatters. No literals in components.
- **Both platforms:** anything native-only gets a `.web.ts(x)` version or a guarded fallback. Keep the App Clip small: no new heavy native dependency without a reason.
- **Haptics** only through `@/components/motion/haptics`, with the named haptics in DECISIONS (confirm, never decorate; never two within ~150 ms).
- **Motion:** ease-out, honour Reduce Motion, values from `theme/motion` or the screen's layout.
- **No comments** unless strictly needed: only where the code would otherwise be "fixed" into a bug (a platform workaround, a constraint you can't see from the code), one short line. Names and types carry the meaning; no doc comments restating them, no narration, specs, dates or history. `// OPEN:` markers and lint directives stay.
- **Files over 300 lines** get split by part (lint enforces it; a file in `longFilesNotYetSplit` in `eslint.config.js` may only shrink, and comes off the list once split).
- **No dead code:** delete it; git keeps history.

## Agent skills

### Issue tracker

GitHub Issues on `Meeszon/cync-minigolf`, through `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five defaults: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/DECISIONS.md` (no ADRs). See `docs/agents/domain.md`.
