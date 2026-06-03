#!/usr/bin/env node
// Minimal BattleTable multiplayer relay (CLI entrypoint).
//
// Run with:
//   npm install --no-save ws
//   node tools/sync-server.js [--port 5180]
//
// Each WebSocket path identifies a room: ws://host:5180/room/<id>. Messages
// from one peer are broadcast to all other peers in the same room. The server
// tracks `hello` messages so it can emit `presence` updates listing currently
// connected peers, and it stamps the bound `senderId` onto every outbound
// message so peers can't impersonate each other within a room.
//
// This is intentionally a short script — no auth, no rate limiting, no
// persistence. Run it on a trusted network or behind your own reverse proxy.
//
// The actual relay logic lives in `./syncRelay.js` so the integration tests
// can share the same code path.

import { createSyncRelay } from "./syncRelay.js";

const port = (() => {
  const idx = process.argv.indexOf("--port");
  return idx >= 0 ? Number(process.argv[idx + 1]) : 5180;
})();

const relay = createSyncRelay(port);
console.log(`[relay] BattleTable sync relay listening on ws://localhost:${relay.port}`);
console.log(`[relay] connect from the app with: ws://localhost:${relay.port}/room/<id>`);

const shutdown = async () => {
  console.log("[relay] shutting down");
  await relay.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
