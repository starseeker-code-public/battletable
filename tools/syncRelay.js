// Reusable BattleTable multiplayer relay.
//
// Exposes `createSyncRelay(port)` which boots a `WebSocketServer` on the
// given port (0 = random) and returns `{ port, close() }`. The relay logic
// is kept in this file so the CLI entrypoint (sync-server.js) and the
// integration tests can share the same code path.

import { WebSocketServer } from "ws";

// Peer-originated messages we're willing to broadcast. `presence` is excluded
// — only the server emits it. `hello` is consumed by the server and never
// re-broadcast (presence delivers the info to other peers instead).
const PEER_BROADCAST_TYPES = new Set(["state", "chat"]);

export const createSyncRelay = (port = 5180, { quiet = false } = {}) => {
  const wss = new WebSocketServer({ port });

  /** room id -> Map<WebSocket, {id, displayName}> */
  const rooms = new Map();

  const broadcast = (room, sender, payload) => {
    const peers = rooms.get(room);
    if (!peers) return;
    const raw = JSON.stringify(payload);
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

    if (!quiet) console.log(`[relay] +peer ${room} (${peers.size} now)`);

    ws.on("message", (data) => {
      let parsed;
      try {
        parsed = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== "object" || typeof parsed.type !== "string") {
        return;
      }

      if (parsed.type === "hello") {
        // Bind this connection to the senderId the peer claims. We accept the
        // first hello a connection sends; subsequent ones are ignored so a
        // peer can't rebrand mid-session and shadow another room member.
        const current = peers.get(ws);
        if (current && current.id == null) {
          const id = typeof parsed.senderId === "string" ? parsed.senderId : null;
          const displayName =
            typeof parsed.displayName === "string"
              ? parsed.displayName.slice(0, 40)
              : "Peer";
          if (id) {
            const collision = Array.from(peers.values()).some((p) => p.id === id);
            if (!collision) {
              peers.set(ws, { id, displayName });
              sendPresence(room);
            }
          }
        }
        return;
      }

      if (!PEER_BROADCAST_TYPES.has(parsed.type)) {
        // Peers MUST NOT originate `presence` (only the server does). Anything
        // else is silently dropped.
        return;
      }

      // Stamp the bound senderId onto the outbound copy so peers can't spoof
      // each other within a room. If a peer hasn't said hello yet, drop the
      // message — we have no identity to attach.
      const bound = peers.get(ws);
      if (!bound || bound.id == null) return;
      const stamped = { ...parsed, senderId: bound.id };
      broadcast(room, ws, stamped);
    });

    ws.on("close", () => {
      peers.delete(ws);
      if (peers.size === 0) rooms.delete(room);
      else sendPresence(room);
      if (!quiet) console.log(`[relay] -peer ${room} (${peers.size} now)`);
    });
  });

  return {
    /** Resolved port (useful when `port=0` requested a random one). */
    get port() {
      const address = wss.address();
      if (address && typeof address === "object") return address.port;
      return port;
    },
    /** Close the server and wait for sockets to drain. */
    close() {
      return new Promise((resolve, reject) => {
        wss.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
};
