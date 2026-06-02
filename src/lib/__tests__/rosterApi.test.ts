import { describe, expect, it, vi } from "vitest";
import {
  createMockRosterClient,
  createRosterClient,
  deployListToTokens,
  RosterListSchema,
  SAMPLE_LISTS,
  validateRosterHost,
  type RosterList,
} from "../rosterApi";

describe("RosterListSchema", () => {
  it("parses a minimum valid list", () => {
    const parsed = RosterListSchema.parse({
      id: "x",
      name: "Test",
      faction: "votann",
      units: [{ name: "Hearthkyn Warriors" }],
    });
    expect(parsed.units[0].models).toBe(1); // default
  });

  it("rejects unknown factions", () => {
    expect(() =>
      RosterListSchema.parse({
        id: "x",
        name: "Test",
        faction: "tyranids",
        units: [],
      }),
    ).toThrow();
  });
});

describe("mock client", () => {
  it("returns sample lists", async () => {
    const client = createMockRosterClient();
    const lists = await client.listLists();
    expect(lists.length).toBeGreaterThan(0);
    const detail = await client.getList(lists[0].id);
    expect(detail.units.length).toBeGreaterThan(0);
  });

  it("rejects unknown list ids", async () => {
    const client = createMockRosterClient();
    await expect(client.getList("nope")).rejects.toThrow();
  });
});

describe("deployListToTokens", () => {
  it("places one token per unit on the chosen side", () => {
    const list = SAMPLE_LISTS[0];
    const tokens = deployListToTokens(list, "board-1", {
      boardWidthIn: 60,
      boardHeightIn: 44,
      side: "blue",
    });
    expect(tokens).toHaveLength(list.units.length);
    for (const t of tokens) {
      // Blue tokens should be in the upper half of the board.
      expect(t.position.y).toBeLessThan(22);
      expect(t.position.x).toBeGreaterThanOrEqual(0);
      expect(t.position.x).toBeLessThanOrEqual(60);
      expect(t.side).toBe("blue");
    }
  });

  it("flips along Y for red side", () => {
    const list = SAMPLE_LISTS[0];
    const blue = deployListToTokens(list, "b", {
      boardWidthIn: 60,
      boardHeightIn: 44,
      side: "blue",
    });
    const red = deployListToTokens(list, "b", {
      boardWidthIn: 60,
      boardHeightIn: 44,
      side: "red",
    });
    for (let i = 0; i < blue.length; i++) {
      expect(red[i].position.y).toBeGreaterThan(blue[i].position.y);
    }
  });

  it("returns no tokens for an empty list", () => {
    const empty: RosterList = {
      id: "e",
      name: "Empty",
      faction: "votann",
      units: [],
    };
    expect(deployListToTokens(empty, "b", { boardWidthIn: 60, boardHeightIn: 44, side: "blue" })).toHaveLength(0);
  });
});

describe("validateRosterHost", () => {
  it("accepts an https url and normalises the trailing slash", () => {
    expect(validateRosterHost("https://roster.example.com/")).toBe(
      "https://roster.example.com",
    );
  });

  it("accepts http for local dev", () => {
    expect(validateRosterHost("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("rejects non-http(s) schemes", () => {
    expect(() => validateRosterHost("javascript:alert(1)")).toThrow();
    expect(() => validateRosterHost("file:///etc/passwd")).toThrow();
  });

  it("rejects empty / unparsable input", () => {
    expect(() => validateRosterHost("")).toThrow();
    expect(() => validateRosterHost("not a url")).toThrow();
  });
});

describe("createRosterClient", () => {
  const jsonResponse = (body: unknown): Response =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  it("sends Authorization: Bearer when a token is configured", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ lists: [] }));
    const client = createRosterClient("https://roster.example.com", {
      token: "abc123",
      fetchImpl,
    });
    await client.listLists();
    const init = fetchImpl.mock.calls[0]?.[1];
    const headers = init?.headers as Record<string, string> | undefined;
    expect(headers?.Authorization).toBe("Bearer abc123");
    expect(init?.credentials).toBe("omit");
  });

  it("falls back to credentials: include when no token is set", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ lists: [] }));
    const client = createRosterClient("https://roster.example.com", { fetchImpl });
    await client.listLists();
    const init = fetchImpl.mock.calls[0]?.[1];
    const headers = init?.headers as Record<string, string> | undefined;
    expect(headers?.Authorization).toBeUndefined();
    expect(init?.credentials).toBe("include");
  });

  it("throws an HTTP error when the API responds non-2xx", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("nope", { status: 401 }));
    const client = createRosterClient("https://roster.example.com", { fetchImpl });
    await expect(client.listLists()).rejects.toThrow(/401/);
  });

  it("refuses to construct against an invalid host", () => {
    expect(() => createRosterClient("javascript:alert(1)")).toThrow();
  });
});
