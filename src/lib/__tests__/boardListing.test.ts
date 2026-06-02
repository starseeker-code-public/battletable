import { describe, expect, it } from "vitest";
import type { SavedBoard } from "@/types/board";
import { filterBoardsByName, sortBoards, BOARD_SORT_LABEL } from "../boardListing";

const board = (
  id: string,
  name: string,
  updatedAt: number,
  tokenCount: number,
  terrainCount: number,
): SavedBoard => ({
  id,
  name,
  config: {
    id: `cfg-${id}`,
    name,
    size: "60x44",
    widthIn: 60,
    heightIn: 44,
    pxPerInch: 14,
    gridInches: 6,
    rulesEdition: "10ed",
    createdAt: updatedAt,
    updatedAt,
  },
  tokens: Array.from({ length: tokenCount }, () => ({
    id: "t",
    boardId: id,
    position: { x: 0, y: 0 },
    rotation: 0,
    baseSize: "32mm-round",
    faction: "votann",
    unitName: "x",
    side: "blue",
  })),
  terrain: Array.from({ length: terrainCount }, () => ({
    id: "te",
    boardId: id,
    kind: "ruin",
    polygon: [],
    position: { x: 0, y: 0 },
    rotation: 0,
    heightTier: 2 as const,
    blocksLos: true,
    providesCover: true,
  })),
  createdAt: updatedAt,
  updatedAt,
});

const fixtures: SavedBoard[] = [
  board("a", "Alpha strike", 100, 5, 2),
  board("b", "Beta brigade", 300, 12, 1),
  board("c", "alpha encore", 200, 0, 9),
  board("d", "Gamma", 50, 30, 30),
];

describe("filterBoardsByName", () => {
  it("returns the full list when the query is empty / whitespace", () => {
    expect(filterBoardsByName(fixtures, "")).toHaveLength(4);
    expect(filterBoardsByName(fixtures, "   ")).toHaveLength(4);
  });

  it("matches case-insensitively as a substring", () => {
    const hits = filterBoardsByName(fixtures, "alpha");
    expect(hits.map((b) => b.id).sort()).toEqual(["a", "c"]);
  });

  it("returns an empty array when nothing matches", () => {
    expect(filterBoardsByName(fixtures, "xenos")).toEqual([]);
  });

  it("returns a fresh array (does not mutate the input)", () => {
    const result = filterBoardsByName(fixtures, "");
    result.push(board("z", "Zeta", 0, 0, 0));
    expect(fixtures).toHaveLength(4);
  });
});

describe("sortBoards", () => {
  it('sorts "recent" by updatedAt descending', () => {
    const out = sortBoards(fixtures, "recent");
    expect(out.map((b) => b.id)).toEqual(["b", "c", "a", "d"]);
  });

  it('sorts "name" alphabetically (case-insensitive, base sensitivity)', () => {
    const out = sortBoards(fixtures, "name");
    // alpha encore < Alpha strike < Beta brigade < Gamma
    expect(out.map((b) => b.id)).toEqual(["c", "a", "b", "d"]);
  });

  it('sorts "tokens" by token count descending', () => {
    const out = sortBoards(fixtures, "tokens");
    expect(out.map((b) => b.id)).toEqual(["d", "b", "a", "c"]);
  });

  it('sorts "terrain" by terrain count descending', () => {
    const out = sortBoards(fixtures, "terrain");
    expect(out.map((b) => b.id)).toEqual(["d", "c", "a", "b"]);
  });

  it("returns a new array without mutating the input", () => {
    const before = fixtures.map((b) => b.id);
    sortBoards(fixtures, "name");
    expect(fixtures.map((b) => b.id)).toEqual(before);
  });

  it("labels every key", () => {
    for (const k of ["recent", "name", "tokens", "terrain"] as const) {
      expect(BOARD_SORT_LABEL[k]).toBeTruthy();
    }
  });
});
