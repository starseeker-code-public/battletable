import { describe, expect, it } from "vitest";
import {
  createMockRosterClient,
  deployListToTokens,
  RosterListSchema,
  SAMPLE_LISTS,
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
