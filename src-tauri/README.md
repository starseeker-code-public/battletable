# BattleTable — Tauri desktop wrap

This directory holds the Tauri 2 desktop wrap configured in Phase 4. To build it you need the [Rust toolchain](https://www.rust-lang.org/tools/install) installed.

```bash
# from the project root:
npm run tauri dev      # hot-reload dev window
npm run tauri build    # produce a native installer in src-tauri/target
```

Icons placeholder: `tauri icon ../public/icon.svg` will generate the per-platform icons into `icons/` (run once after first install).
