#!/usr/bin/env node
// Minimal BattleTable multiplayer relay.
//
// Run with:
//   npm install --no-save ws
//   node tools/sync-server.js [--port 5180]
//
// Each WebSocket path identifies a room: ws://host:5180/room/<id>. Messages
// from one peer are broadcast to all other peers in the same room. The server
// also tracks `hello` messages so it can emit `presence` updates listing
// currently-connected peers.
//
// This is intentionally a 100-line script — no auth, no rate limiting, no
// persistence. Run it on a trusted network or behind your own reverse proxy.

import { WebSocketServer } from "ws";

const port = (() => {
  const idx = process.argv.indexOf("--port");
  return idx >= 0 ? Number(process.argv[idx + 1]) : 5180;
})();

const wss = new WebSocketServer({ port, path: undefined });

/** room id -> Map<WebSocket, {id, displayName}> */
const rooms = new Map();

const broadcast = (room, sender, raw) => {
  const peers = rooms.get(room);
  if (!peers) return;
  for (const [ws] of peers) {
    if (ws === sender) continue;
    if (ws.readyState === ws.OPEN) ws.send(raw);
  }
};

const sendPresence = (room) => {
  const peers = rooms.get(room);
  if (!peers) return;
  const list = Array.from(peers.values()).filter((p) => p.id != null);
  const msg = JSON.stringify({ type: "presence", peers: list });
  for (const [ws] of peers) {
    if (ws.readyState === ws.OPEN) ws.send(msg);
  }
};

wss.on("connection", (ws, req) => {
  const room = req.url || "/";
  if (!rooms.has(room)) rooms.set(room, new Map());
  const peers = rooms.get(room);
  peers.set(ws, { id: null, displayName: null });

  console.log(`[relay] +peer ${room} (${peers.size} now)`);

  ws.on("message", (data) => {
    let parsed;
    try {
      parsed = JSON.parse(data.toString());
    } catch {
      return;
    }
    if (parsed && parsed.type === "hello") {
      peers.set(ws, { id: parsed.senderId, displayName: parsed.displayName });
      sendPresence(room);
      return;
    }
    broadcast(room, ws, data.toString());
  });

  ws.on("close", () => {
    peers.delete(ws);
    if (peers.size === 0) rooms.delete(room);
    else sendPresence(room);
    console.log(`[relay] -peer ${room} (${peers.size} now)`);
  });
});

console.log(`[relay] BattleTable sync relay listening on ws://localhost:${port}`);
console.log(`[relay] connect from the app with: ws://localhost:${port}/room/<id>`);
