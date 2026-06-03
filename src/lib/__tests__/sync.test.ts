import { describe, expect, it } from "vitest";
import {
  SYNC_PROTOCOL_VERSION,
  acceptStatePayload,
  buildStateMessage,
  decodeMessage,
  encodeMessage,
  type StateMessage,
} from "../sync";
import type { BoardConfig } from "@/types/board";

const config: BoardConfig = {
  id: "board-1",
  name: "Test",
  size: "60x44",
  widthIn: 60,
  heightIn: 44,
  pxPerInch: 14,
  gridInches: 6,
  rulesEdition: "10ed",
  createdAt: 0,
  updatedAt: 0,
};

describe("sync protocol", () => {
  it("round-trips a state message", () => {
    const msg = buildStateMessage("peer-1", 3, config, [], []);
    const wire = encodeMessage(msg);
    const decoded = decodeMessage(wire);
    expect(decoded?.type).toBe("state");
    expect((decoded as StateMessage).seq).toBe(3);
    expect((decoded as StateMessage).senderId).toBe("peer-1");
  });

  it("rejects garbage JSON", () => {
    expect(decodeMessage("not json")).toBeNull();
  });

  it("rejects messages with the wrong shape", () => {
    expect(decodeMessage(JSON.stringify({ type: "unknown" }))).toBeNull();
    expect(decodeMessage(JSON.stringify({ type: "state" }))).toBeNull();
  });

  it("accepts a presence broadcast", () => {
    const wire = JSON.stringify({
      type: "presence",
      peers: [{ id: "a", displayName: "Alice" }],
    });
    const decoded = decodeMessage(wire);
    expect(decoded?.type).toBe("presence");
  });

  it("acceptStatePayload validates the protocol version", () => {
    const msg = buildStateMessage("peer-1", 1, config, [], []);
    const ok = acceptStatePayload(msg.payload);
    expect(ok).not.toBeNull();

    const badVersion = {
      ...msg.payload,
      v: (SYNC_PROTOCOL_VERSION + 1) as typeof SYNC_PROTOCOL_VERSION,
    };
    expect(acceptStatePayload(badVersion)).toBeNull();
  });

  it("acceptStatePayload rejects malformed payloads", () => {
    expect(acceptStatePayload({ v: SYNC_PROTOCOL_VERSION })).toBeNull();
    expect(
      acceptStatePayload({
        v: SYNC_PROTOCOL_VERSION,
        config,
        tokens: "nope",
        terrain: [],
      }),
    ).toBeNull();
  });

  it("acceptStatePayload rejects a state with structurally bad tokens", () => {
    // A peer sending a token whose position field is a string (rather than a
    // {x: number, y: number}) must NOT land in the canvas store.
    const malformed = {
      v: SYNC_PROTOCOL_VERSION,
      config,
      tokens: [
        {
          id: "t-1",
          boardId: "b",
          position: "lol",
          rotation: 0,
          baseSize: "32mm-round",
          faction: "votann",
          unitName: "Hearthkyn",
          side: "blue",
        },
      ],
      terrain: [],
    };
    expect(acceptStatePayload(malformed)).toBeNull();
  });

  it("acceptStatePayload accepts unknown enum values for forward-compat", () => {
    // An 11ed peer sending a faction the current client doesn't know about
    // must still be accepted — the wire schema validates structural shape
    // (string), not the in-app TS union.
    const futurePayload = {
      v: SYNC_PROTOCOL_VERSION,
      config,
      tokens: [
        {
          id: "t-1",
          boardId: "b",
          position: { x: 1, y: 1 },
          rotation: 0,
          baseSize: "32mm-round",
          faction: "future-edition-faction",
          unitName: "Mystery Unit",
          side: "blue",
        },
      ],
      terrain: [],
    };
    expect(acceptStatePayload(futurePayload)).not.toBeNull();
  });
});
