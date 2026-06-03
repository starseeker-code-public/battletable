# Tacticum

A top-down digital tabletop planner for **Warhammer 40K, 10th edition**. Built
as a client-side React + Konva app that runs in the browser, installs as a
PWA, and can also be packaged with Tauri for the desktop.

The user story: pull this up on a phone or tablet at the FLGS to settle
line-of-sight arguments, plan a 9″ charge, lay out a balanced battlefield
before unboxing models, or capture a snapshot of your finished game.

> The original brief lives at [`env/pp3-battletable.md`](env/pp3-battletable.md)
> (gitignored). Phases 1–5 came from there; phases 6–16 are post-brief
> reliability, UX, and performance work, and phase 17 is the 1.0.0 polish
> pass (changelog, type tightening, relay integration tests). Per-phase
> detail lives in commit messages.

## Quick start

```bash
npm install
npm run dev           # vite dev server on :5173
npm run build         # production bundle into dist/
npm run preview       # serve the built bundle locally
```

Other scripts:

```bash
npm test              # vitest (unit + component + relay integration, ~235 tests)
npm run test:watch    # vitest in watch mode
npm run test:e2e      # Playwright against `npm run preview`
npm run typecheck     # tsc -b --noEmit
npm run lint          # eslint .
npm run tauri dev     # desktop dev (requires Rust — see src-tauri/README.md)
```

## What it does

- **2D top-down board** at the GW tournament standard 60×44″ (also 60×48,
  44×30 narrative, 22×30 Combat Patrol). Inch ruler + grid.
- **Tokens** for every standard base size (25mm round → 170×105 oval bars).
- **Terrain** placed as rectangle / circle / polygon / preset from a 32-piece
  library (ruins, woods, hills, industrial, fortifications).
- **Line of sight** between two tokens via the §6.5 algorithm
  (9-point perimeter sampling, 81 ray pairs, AABB-pruned via R-tree). Green
  rays clear, red blocked.
- **What can shoot what** — pick a token, see every enemy in LOS + weapon
  range, with a status panel.
- **Movement constraints** — drag a token, see the path; red if it exceeds M.
- **Charge ranges** (6″ + 12″) as toggleable discs around selected tokens.
- **Objective control radius** (3″) and **deep-strike exclusion** (9″)
  overlays per the 10th-ed rules.
- **Mission presets** — six canonical deployment maps, five primary missions.
- **Battlefield generator** — seeded, symmetric, density-controlled, with
  twelve GW Tournament Companion-style layouts.
- **Photo overlay** — drop a snapshot of your real board under the digital
  layer; two-point calibration anchors inches to pixels.
- **PWA** — installable, works offline at the FLGS.
- **Multiplayer (optional)** — WebSocket relay lets two players plan a
  deployment together remotely. Tiny relay server at
  [`tools/sync-server.js`](tools/sync-server.js).
- **Auto-save**, **save-over an existing board**, **inline rename**,
  **bulk delete**, **search + sort** on the Boards page.
- **Roster import** — pulls unit lists from PP4 Roster (or a sample fallback)
  and drops tokens at the chosen deployment edge.

## Architecture at a glance

```
src/
├── components/        UI building blocks (Canvas, SidePanel, Toolbar, dialogs)
│   └── Canvas/        Konva layer wrappers
├── data/              Static catalogues (factions, terrain presets, missions,
│                      tournament layouts, rules edition profiles)
├── lib/               Pure helpers — geometry, LOS, generator, gestures,
│                      image compression, sync protocol, board Dexie wrapper,
│                      …
├── pages/             Routes — Board, Boards, Settings
├── store/             Zustand stores — canvasStore (single source of truth
│                      for the current board), savedBoardsStore (IndexedDB),
│                      syncStore, settingsStore, autoSaveStatusStore
└── types/             Domain types shared across modules
```

State management uses Zustand stores; persistence uses Dexie (IndexedDB) for
saved boards and `zustand/persist` (localStorage) for user settings. The
canvas is React + react-konva; the LOS / movement / generator algorithms
are pure TypeScript so they're easy to unit-test in isolation.

### Coordinate spaces

- All geometry is stored in **board inches**.
- Konva nodes render in **pixels** via `pxPerInch * zoom`.
- The conversion happens at render time only; the store never sees pixels.

### Tooling

- React 19 · TypeScript 5 (strict) · Vite 6
- Konva 9 / react-konva 19
- Zustand 5 · Dexie 4 (IndexedDB)
- Tailwind CSS 4
- Vitest + Testing Library · Playwright
- ESLint flat config · Prettier · vite-plugin-pwa
- Tauri 2 (desktop scaffold — see [`src-tauri/README.md`](src-tauri/README.md))

## Multiplayer

```bash
# In one terminal — start the relay
npm install --no-save ws
node tools/sync-server.js              # listens on ws://localhost:5180

# In two browser windows — open Sync, point at ws://localhost:5180/room/foo
```

The relay is intentionally minimal: rooms by URL path, broadcasts within a
room, server stamps the bound `senderId` onto every outbound message so
peers can't impersonate each other. No auth, no rate limiting, no
persistence — run it on a trusted network or behind your own reverse proxy.

The photo overlay is deliberately **not synced** — each peer loads their own.

## Persistence

| Layer | Stored in | Notes |
|---|---|---|
| Saved boards (tokens + terrain) | IndexedDB → `boards` table | Schema v2 |
| Photo overlays | IndexedDB → `backgrounds` table (split) | Loaded only on Open |
| User settings | `localStorage` (`battletable.settings`) | Persisted via `zustand/persist` |
| In-flight canvas state | Zustand memory only | Lost on tab close unless auto-save is on |

The Phase 7 migration (legacy localStorage → IndexedDB) runs idempotently on
every boot. The Phase 16 v1 → v2 schema upgrade (split backgrounds out of
the main table) runs once via Dexie's `upgrade()` hook.

## Testing

```bash
npm test          # all vitest suites
npm run test:e2e  # Playwright: needs `npx playwright install chromium` once
```

Vitest coverage spans the pure libraries (geometry, LOS, generator,
intersection, marquee math, image compression, gestures, mission helpers,
roster parsing, sync protocol marshalling, board listing sort/filter, auto-
save scheduler, board database CRUD + schema split, etc) and the major
stores (canvasStore, savedBoardsStore, syncStore, settingsStore,
autoSaveStatusStore). Component tests cover the Dialog shell, ErrorBoundary,
BoardCard rename, and BoardsPage bulk selection.

Playwright covers the round-trip flow that matters most: place tokens +
terrain, save, reload, restore — plus save-over no-duplicate, search filter,
and the grouped-undo behaviour.

## Deployment

Static SPA. `npm run build` writes to `dist/`. Wired for **Cloudflare Pages**:

- [`public/_redirects`](public/_redirects) — SPA fallback to `index.html`.
- [`public/_headers`](public/_headers) — long cache on hashed assets, short
  cache on the HTML shell, `no-cache` on the service worker, baseline
  security headers (`X-Content-Type-Options`, `Referrer-Policy`,
  restrictive `Permissions-Policy`).

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs
typecheck + lint + tests + build on push/PR, plus a separate Playwright job.

## Keyboard shortcuts

| Key | Action |
|---|---|
| V | Select tool |
| T | Place token |
| R | Place terrain |
| M | Measure |
| L | Line of sight |
| S | What can shoot what |
| H | Pan |
| O | Mission dialog |
| P | Photo overlay |
| Ctrl/Cmd + Z | Undo |
| Ctrl/Cmd + Shift + Z | Redo |
| Del / Backspace | Delete selection |

A first-launch onboarding overlay lists the toolbar and shortcuts; reopen
it any time via the `?` button in the header.

## Project structure (key files)

- [`src/lib/los.ts`](src/lib/los.ts) — 81-ray LOS algorithm.
- [`src/lib/generator.ts`](src/lib/generator.ts) — seeded battlefield generator.
- [`src/lib/sync.ts`](src/lib/sync.ts) + [`src/lib/syncClient.ts`](src/lib/syncClient.ts) — multiplayer protocol + client.
- [`src/lib/autoSave.ts`](src/lib/autoSave.ts) — debounced auto-save scheduler.
- [`src/lib/boardDb.ts`](src/lib/boardDb.ts) — Dexie wrapper, schema v2 (split backgrounds).
- [`src/data/rules.ts`](src/data/rules.ts) — edition-keyed rule constants (10ed / 11ed placeholder).
- [`src/components/Canvas/BattleCanvas.tsx`](src/components/Canvas/BattleCanvas.tsx) — main canvas + event handling.
- [`src/store/canvasStore.ts`](src/store/canvasStore.ts) — central state, history grouping, mission overlays, etc.
- [`src-tauri/`](src-tauri/) — Tauri 2 desktop wrap (config only; never built — see its own README).
- [`tools/sync-server.js`](tools/sync-server.js) — minimal multiplayer relay.

## Status

All five brief phases shipped. Eleven post-brief phases shipped on top:
rules-edition switching, IndexedDB persistence, CI + E2E + mobile gestures,
bundle splitting + Cloudflare deploy, error boundary + dialog accessibility,
save-over + image compression + marquee select, history grouping, boards-page
search/sort + auto-save, status badge + sort persistence + inline rename,
bulk delete + lightweight listing + LOS perf + reduced-motion + onboarding,
echo-loop fix + grouped-history subscription gate + sync-server hardening +
split background table. A final polish pass (phase 17) added the changelog,
a tightened `BoardUpdatePatch` type on the boards store, single-room
documentation + an auto-save concurrency guard, end-to-end relay integration
tests under [`tools/__tests__/`](tools/__tests__/), and bumped the package
and Tauri config to 1.0.0.

`npm test` runs ~235 tests across ~32 files (unit + component + Node-side
relay integration) plus 4 Playwright tests. TypeScript strict, ESLint clean.

## Changelog

Release notes live in [`CHANGELOG.md`](CHANGELOG.md). The 1.0.0 entry
summarises everything that shipped across the brief's phases 1–5 and the
twelve post-brief phases that followed, plus the known limitations
(unverified Tauri build, 11th-edition placeholders, etc.). Per-phase
detail is in commit messages — `git log --oneline` is the cleanest read.

## ToDo

- **Replace the placeholder domain** — update the canonical URL and Open Graph image URL in [`index.html`](index.html) (search for `tacticum.app`) with the real production URL once the Cloudflare Pages deployment is live.
- **Add `public/og-image.png`** — create a 1200×630 PNG for link previews (Slack, WhatsApp, iMessage, Twitter/X). The existing [`public/icon.svg`](public/icon.svg) is a good starting point to build the preview image from.
