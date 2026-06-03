# Changelog

All notable changes to this project. The format roughly follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions use
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

The pre-1.0 work is captured as the original brief phases (1–5) plus
eleven post-brief reliability and UX phases (6–16) and the final polish
pass (17). Earlier phase-level notes live in commit messages
(`git log --grep "Phase"`).

## 1.0.0 — initial release

First version considered shippable. All five brief phases plus twelve
post-brief improvement phases.

### Highlights

- **Canvas:** 60×44″ (and 60×48 / 44×30 / 22×30) battlefield with inch
  ruler, grid, tokens for every standard base size, terrain (rect / circle
  / polygon / 32-piece preset library), pan + pinch-zoom.
- **Rules helpers (10th edition):** 81-ray base-to-base line-of-sight,
  6″/12″ charge ranges, 3″ objective-control disc, 9″ deep-strike
  exclusion, what-can-shoot-what mode with weapon range.
- **Mission & generator:** six canonical 10th-ed deployment maps, five
  primary missions, twelve GW Tournament Companion-style preset layouts,
  seeded balanced-battlefield generator.
- **Photo overlay:** import a snapshot of your real board with two-point
  inches-to-pixels calibration; auto-compressed to ≤ 2048 px on import.
- **Persistence:** IndexedDB via Dexie with schema v2 (split background
  table — listing is cheap regardless of photo size). One-time migration
  from the original localStorage scheme.
- **Multiplayer (optional):** WebSocket relay scaffold + tiny Node server
  in `tools/`. Server stamps `senderId`, allowlists message types, refuses
  hello-id collisions. Real integration tests cover the validation.
- **UX:** lazy-loaded dialogs with shared accessibility shell (focus trap,
  Escape, restored focus, ARIA), error boundary, onboarding overlay on
  first launch, marquee multi-select, history grouping (token bursts
  collapse to one undo step), save-over an existing board, inline rename,
  bulk delete, search + persisted sort, auto-save with status badge,
  reduced-motion respect, focus-visible ring.
- **Platforms:** PWA-installable, Cloudflare Pages-ready (`_redirects`
  + `_headers`), Tauri 2 scaffold for desktop.
- **Quality:** GitHub Actions CI (typecheck → lint → test → build +
  Playwright). Strict TypeScript, ESLint clean, ~235 unit tests across
  ~32 files plus 4 Playwright E2E tests.

### Known limitations

- Tauri scaffold has never been built in CI (no Rust toolchain in the
  development environment). Local dev needs `rustup` + WebView2 /
  WebKitGTK.
- 11th-edition rule constants are placeholders in
  [`src/data/rules.ts`](src/data/rules.ts) until GW publishes.
- Roster API authentication is bearer-token-or-cookies; PP4's actual
  contract may need further tightening once it ships.
- Photo overlays are not synced over multiplayer — each peer loads their
  own.
