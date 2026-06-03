// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { createSyncRelay } from "../syncRelay.js";

/**
 * Helpers for integration-testing the relay. Each test boots a fresh relay
 * on a random port (port=0) and tears it down afterwards.
 */

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const openSocket = (url) =>
  new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.on("open", () => resolve(ws));
    ws.on("error", reject);
  });

const collectMessages = (ws) => {
  const received = [];
  ws.on("message", (data) => {
    try {
      received.push(JSON.parse(data.toString()));
    } catch {
      received.push({ raw: data.toString() });
    }
  });
  return received;
};

describe("sync relay (integration)", () => {
  let relay;
  let url;

  beforeEach(async () => {
    relay = createSyncRelay(0, { quiet: true });
    // Wait for the server to bind so .port returns a real value.
    await wait(20);
    url = `ws://127.0.0.1:${relay.port}/room/test`;
  });

  afterEach(async () => {
    await relay.close();
  });

  it("broadcasts a peer's state message to other peers in the same room", async () => {
    const alice = await openSocket(url);
    const bob = await openSocket(url);
    const bobReceived = collectMessages(bob);
    // Both peers identify themselves first.
    alice.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "Alice" }));
    bob.send(JSON.stringify({ type: "hello", senderId: "bob", displayName: "Bob" }));
    await wait(30);

    alice.send(
      JSON.stringify({
        type: "state",
        seq: 1,
        senderId: "alice",
        payload: { v: 1, config: {}, tokens: [], terrain: [] },
      }),
    );
    await wait(30);

    const stateMsgs = bobReceived.filter((m) => m.type === "state");
    expect(stateMsgs).toHaveLength(1);
    expect(stateMsgs[0].senderId).toBe("alice");

    alice.close();
    bob.close();
  });

  it("stamps the bound senderId — peers cannot spoof another peer's id", async () => {
    const alice = await openSocket(url);
    const bob = await openSocket(url);
    const bobReceived = collectMessages(bob);
    alice.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "Alice" }));
    bob.send(JSON.stringify({ type: "hello", senderId: "bob", displayName: "Bob" }));
    await wait(30);

    // Alice claims her message is from Bob. Server must overwrite.
    alice.send(
      JSON.stringify({
        type: "state",
        seq: 1,
        senderId: "bob",
        payload: { v: 1, config: {}, tokens: [], terrain: [] },
      }),
    );
    await wait(30);

    const stateMsgs = bobReceived.filter((m) => m.type === "state");
    expect(stateMsgs).toHaveLength(1);
    expect(stateMsgs[0].senderId).toBe("alice"); // server-stamped, not "bob"

    alice.close();
    bob.close();
  });

  it("drops peer-originated presence messages (only the server emits presence)", async () => {
    const alice = await openSocket(url);
    const bob = await openSocket(url);
    const bobReceived = collectMessages(bob);
    alice.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "Alice" }));
    bob.send(JSON.stringify({ type: "hello", senderId: "bob", displayName: "Bob" }));
    await wait(30);

    // Clear presence broadcasts triggered by the helloes above.
    const baselinePresence = bobReceived.filter((m) => m.type === "presence").length;

    // Alice tries to inject a fake presence list.
    alice.send(
      JSON.stringify({
        type: "presence",
        peers: [{ id: "fake-evil-id", displayName: "Hacker" }],
      }),
    );
    await wait(30);

    const presenceMsgs = bobReceived.filter((m) => m.type === "presence");
    expect(presenceMsgs.length).toBe(baselinePresence);
    // And in particular, nothing claims the fake id.
    for (const p of presenceMsgs) {
      for (const peer of p.peers) {
        expect(peer.id).not.toBe("fake-evil-id");
      }
    }

    alice.close();
    bob.close();
  });

  it("hello-id collisions silently refuse the second connection's claim", async () => {
    const alice1 = await openSocket(url);
    const alice2 = await openSocket(url);
    const alice2Received = collectMessages(alice2);
    alice1.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "A1" }));
    // alice2 also claims "alice" — server should ignore.
    alice2.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "A2" }));
    await wait(30);

    // alice2 is still unbound, so any state it sends gets dropped.
    alice2.send(
      JSON.stringify({
        type: "state",
        seq: 1,
        senderId: "alice",
        payload: { v: 1, config: {}, tokens: [], terrain: [] },
      }),
    );
    await wait(30);

    // alice2 should NOT see its own state echoed (relay never broadcasts to
    // sender) and presence should never list two "alice" entries.
    const presence = alice2Received.filter((m) => m.type === "presence");
    for (const p of presence) {
      const aliceCount = p.peers.filter((peer) => peer.id === "alice").length;
      expect(aliceCount).toBeLessThanOrEqual(1);
    }

    alice1.close();
    alice2.close();
  });

  it("drops messages from peers who haven't sent hello yet", async () => {
    const alice = await openSocket(url);
    const bob = await openSocket(url);
    const bobReceived = collectMessages(bob);
    bob.send(JSON.stringify({ type: "hello", senderId: "bob", displayName: "Bob" }));
    await wait(30);

    // Alice never sent hello — her state must NOT be forwarded.
    alice.send(
      JSON.stringify({
        type: "state",
        seq: 1,
        senderId: "alice",
        payload: { v: 1, config: {}, tokens: [], terrain: [] },
      }),
    );
    await wait(30);

    expect(bobReceived.filter((m) => m.type === "state")).toHaveLength(0);

    alice.close();
    bob.close();
  });

  it("ignores garbage payloads safely", async () => {
    const alice = await openSocket(url);
    const bob = await openSocket(url);
    const bobReceived = collectMessages(bob);
    alice.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "Alice" }));
    bob.send(JSON.stringify({ type: "hello", senderId: "bob", displayName: "Bob" }));
    await wait(30);
    const baseline = bobReceived.length;

    alice.send("not json");
    alice.send(JSON.stringify(null));
    alice.send(JSON.stringify({ no: "type field" }));
    alice.send(JSON.stringify({ type: "unknown-message" }));
    await wait(30);

    // None of those should have produced any new traffic to Bob.
    expect(bobReceived.length).toBe(baseline);

    alice.close();
    bob.close();
  });

  it("drops messages over the rate limit", async () => {
    // Spin up a relay with a tight 5/s budget so a burst of 12 messages is
    // forced to overflow; assert the other peer receives at most ~one bucket
    // worth (5 tokens + a small refill over the 60 ms wait ≈ 5-6 frames).
    await relay.close();
    relay = createSyncRelay(0, { quiet: true, ratePerSecond: 5 });
    await wait(20);
    const tightUrl = `ws://127.0.0.1:${relay.port}/room/rate`;
    const alice = await openSocket(tightUrl);
    const bob = await openSocket(tightUrl);
    const bobReceived = collectMessages(bob);
    alice.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "Alice" }));
    bob.send(JSON.stringify({ type: "hello", senderId: "bob", displayName: "Bob" }));
    await wait(30);
    const baseline = bobReceived.filter((m) => m.type === "state").length;

    for (let i = 0; i < 12; i++) {
      alice.send(
        JSON.stringify({
          type: "state",
          seq: i,
          senderId: "alice",
          payload: { v: 1, config: {}, tokens: [], terrain: [] },
        }),
      );
    }
    await wait(60);

    const got = bobReceived.filter((m) => m.type === "state").length - baseline;
    expect(got).toBeGreaterThan(0);
    // Bucket = 5 initial tokens, plus refill of ~0.3 token in the 60 ms wait.
    // Anything more than 7 indicates the limiter isn't engaging.
    expect(got).toBeLessThanOrEqual(7);
    alice.close();
    bob.close();
  });

  it("refuses connections whose Origin is not in the allowlist", async () => {
    await relay.close();
    relay = createSyncRelay(0, {
      quiet: true,
      allowedOrigins: ["https://battletable.example"],
    });
    await wait(20);
    const u = `ws://127.0.0.1:${relay.port}/room/origin`;
    // Connect with a disallowed origin and expect an error / close.
    const reject = await new Promise((resolve) => {
      const ws = new WebSocket(u, { headers: { Origin: "https://evil.example" } });
      ws.on("open", () => {
        ws.close();
        resolve("opened");
      });
      ws.on("error", () => resolve("error"));
      ws.on("unexpected-response", () => resolve("rejected"));
    });
    expect(reject).not.toBe("opened");
  });

  it("accepts connections whose Origin is in the allowlist (case-insensitive)", async () => {
    await relay.close();
    relay = createSyncRelay(0, {
      quiet: true,
      allowedOrigins: ["https://battletable.example"],
    });
    await wait(20);
    const u = `ws://127.0.0.1:${relay.port}/room/origin-ok`;
    // Mixed-case Origin must still match — RFC 6454 lowercase normalisation
    // happens in clients, but we defend in depth.
    const outcome = await new Promise((resolve) => {
      const ws = new WebSocket(u, { headers: { Origin: "https://BattleTable.Example" } });
      ws.on("open", () => {
        ws.close();
        resolve("opened");
      });
      ws.on("error", () => resolve("error"));
    });
    expect(outcome).toBe("opened");
  });

  it("enforces maxMessageBytes at the protocol layer", async () => {
    await relay.close();
    relay = createSyncRelay(0, { quiet: true, maxMessageBytes: 256 });
    await wait(20);
    const u = `ws://127.0.0.1:${relay.port}/room/size`;
    const alice = await openSocket(u);
    const bob = await openSocket(u);
    const bobReceived = collectMessages(bob);
    alice.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "Alice" }));
    bob.send(JSON.stringify({ type: "hello", senderId: "bob", displayName: "Bob" }));
    await wait(30);
    const baseline = bobReceived.filter((m) => m.type === "state").length;

    // Build a payload comfortably larger than the 256-byte cap.
    const huge = JSON.stringify({
      type: "state",
      seq: 1,
      senderId: "alice",
      payload: {
        v: 1,
        config: {},
        tokens: [],
        terrain: [],
        filler: "x".repeat(2000),
      },
    });
    // ws closes the socket on oversized frames; swallow the close-related error.
    alice.on("error", () => {});
    alice.send(huge);
    await wait(40);

    const got = bobReceived.filter((m) => m.type === "state").length - baseline;
    expect(got).toBe(0);
    try {
      alice.close();
    } catch {
      // already closed by the size cap
    }
    bob.close();
  });

  it("isolates rooms — a peer in room A does not see room B traffic", async () => {
    const a = await openSocket(`ws://127.0.0.1:${relay.port}/room/A`);
    const b = await openSocket(`ws://127.0.0.1:${relay.port}/room/B`);
    const bReceived = collectMessages(b);
    a.send(JSON.stringify({ type: "hello", senderId: "alice", displayName: "Alice" }));
    b.send(JSON.stringify({ type: "hello", senderId: "bob", displayName: "Bob" }));
    await wait(30);
    const baseline = bReceived.length;

    a.send(
      JSON.stringify({
        type: "state",
        seq: 1,
        senderId: "alice",
        payload: { v: 1, config: {}, tokens: [], terrain: [] },
      }),
    );
    await wait(30);

    expect(bReceived.length).toBe(baseline);

    a.close();
    b.close();
  });
});
