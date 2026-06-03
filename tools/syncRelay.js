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

// Defaults for the per-connection guards. Sized for the BattleTable client's
// typical traffic: state messages debounced at 250 ms upstream means ≤ 4/s
// of state plus the occasional chat — 30/s leaves plenty of headroom while
// stopping a flood at ~30× normal. Background photos aren't synced (see
// src/lib/sync.ts), so state payloads stay small and 256 KB is generous.
const DEFAULT_MAX_MESSAGE_BYTES = 256 * 1024;
const DEFAULT_RATE_PER_SECOND = 30;

/**
 * Start a multiplayer relay on `port` (0 = random). Options:
 *
 * - `quiet`: suppress connection log lines (used in tests).
 * - `allowedOrigins`: list of permitted `Origin` headers, matched
 *   case-insensitively. `null` (default) means accept any origin — fine for
 *   `localhost`. Set to e.g. `["https://battletable.example"]` when running
 *   the relay on a public host that should only serve a known deployment.
 * - `maxMessageBytes`: per-frame size cap, enforced by `ws` at the protocol
 *   layer. Frames over this size are dropped before the message event fires.
 * - `ratePerSecond`: per-connection message ceiling, refilled continuously.
 *   Excess messages are silently dropped.
 */
export const createSyncRelay = (
  port = 5180,
  {
    quiet = false,
    allowedOrigins = null,
    maxMessageBytes = DEFAULT_MAX_MESSAGE_BYTES,
    ratePerSecond = DEFAULT_RATE_PER_SECOND,
  } = {},
) => {
  const normalizedAllowed =
    allowedOrigins != null ? allowedOrigins.map((o) => o.toLowerCase()) : null;
  const verifyClient =
    normalizedAllowed != null
      ? ({ origin }, cb) => {
          if (origin && normalizedAllowed.includes(origin.toLowerCase())) cb(true);
          else cb(false, 403, "Origin not allowed");
        }
      : undefined;
  const wss = new WebSocketServer({ port, verifyClient, maxPayload: maxMessageBytes });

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
    // Token bucket: starts full, refills at `ratePerSecond` per second up to
    // the same cap. `consume()` returns false when over budget so the message
    // can be dropped.
    const bucket = { tokens: ratePerSecond, lastRefill: Date.now() };
    const consume = () => {
      const nowMs = Date.now();
      const elapsed = nowMs - bucket.lastRefill;
      if (elapsed > 0) {
        bucket.tokens = Math.min(ratePerSecond, bucket.tokens + (elapsed * ratePerSecond) / 1000);
        bucket.lastRefill = nowMs;
      }
      if (bucket.tokens < 1) return false;
      bucket.tokens -= 1;
      return true;
    };
    peers.set(ws, { id: null, displayName: null });

    // Absorb per-connection errors (oversized frames, malformed protocol,
    // socket-level resets) so they don't crash the process. The `close`
    // handler below will then clean up the room membership.
    ws.on("error", () => {
      // intentionally silent — close handler runs next and tears down
    });

    if (!quiet) console.log(`[relay] +peer ${room} (${peers.size} now)`);

    ws.on("message", (data) => {
      // Oversized frames are dropped by `WebSocketServer({ maxPayload })`
      // at the protocol layer before the message event ever fires, so we
      // don't need a JS-level size guard here — and a `data.length` check
      // would be wrong anyway (UTF-16 code units, not bytes).
      if (!consume()) return;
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
