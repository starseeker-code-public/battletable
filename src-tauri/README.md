# BattleTable — Tauri 2 desktop wrap

This directory holds the Tauri 2 desktop wrap configured in Phase 4. The
frontend (Vite + React) is reused unchanged; Tauri provides a native window,
filesystem access, and packaged installers for macOS / Windows / Linux.

> **Heads up.** I scaffolded this directory but never built it from CI — that
> needs the Rust toolchain. Everything below is verified by config inspection
> only; the first real `cargo` invocation is on you.

## One-time setup (per developer machine)

1. **Install Rust** via [rustup](https://rustup.rs). On Windows you also need
   "Microsoft Visual Studio Build Tools 2022 (C++ Build Tools)".
2. **Install Tauri 2's prerequisites** for your platform — see
   <https://v2.tauri.app/start/prerequisites/>. WebView2 is bundled on
   Windows 11; Linux needs `libwebkit2gtk-4.1-dev`; macOS needs Xcode CLI.
3. **Generate platform icons** (PNG / ICO / ICNS) from the SVG once:

   ```bash
   npx tauri icon ./public/icon.svg
   ```

   This writes into `src-tauri/icons/` (gitignored).

## Day-to-day commands

From the repo root:

```bash
# Dev mode: opens a native window pointed at vite's dev server.
npm run tauri dev

# Production: produces installers in src-tauri/target/release/bundle/
npm run tauri build
```

## What's configured

- **`tauri.conf.json`**: window 1280×800 (min 960×640), product name
  "BattleTable", identifier `com.battletable.app`. CSP is locked down to
  `default-src 'self'; img-src 'self' data: blob:; style-src 'self'
  'unsafe-inline'; font-src 'self' data:; connect-src 'self' https:;`. Tighten
  `connect-src` once you know your Roster host.
- **`capabilities/default.json`**: only `core:default`. No file-system, no
  shell, no notification permissions until something needs them.
- **`Cargo.toml`**: pinned to Tauri 2 with the default features only.
  `serde` and `serde_json` are present for future invoke handlers.
- **`src/main.rs` / `src/lib.rs`**: vanilla Tauri 2 entry, no custom
  commands yet. Wire commands here when the app needs OS integration (e.g.
  reading a `.btb.json` from disk without the file picker).

## Going to release

1. Bump the version in **three places**: `package.json`, `Cargo.toml`,
   `tauri.conf.json`. They must match or the bundler will warn.
2. `npm run tauri build` produces:
   - macOS: `.app` + `.dmg`
   - Windows: `.msi` + `.exe` installer
   - Linux: `.deb` + `.AppImage`
3. Sign for distribution per Tauri's
   [signing guide](https://v2.tauri.app/distribute/sign/).

## Known gaps

- **No code signing yet** — bundles are unsigned. macOS will refuse to open
  them without right-click → Open the first time; Windows shows a SmartScreen
  warning.
- **Auto-updater not configured.** Tauri 2 supports `tauri-plugin-updater`;
  add it (and a signing key) before shipping past a single test build.
- **Photos in IndexedDB don't migrate to a desktop file path.** Saved boards
  with photo overlays still live in IndexedDB inside the WebView, not on the
  user's filesystem. That's fine for parity with the web build but means
  uninstalling the desktop app drops your boards. A "Export all" toolbar
  action that writes `.btb.json` files to disk via the Tauri filesystem API
  would close this gap.
- **IndexedDB schema v1 → v2 migration runs on first launch after upgrade.**
  Phase 16 split the photo overlay into its own Dexie table so listing the
  Saved-boards page no longer pulls every photo off disk. Existing user data
  is migrated by Dexie's `upgrade()` hook on first open of the new build —
  visibly slower than usual on a board collection with many photos. A fresh
  install never sees this; the migration is idempotent and runs at most once.
