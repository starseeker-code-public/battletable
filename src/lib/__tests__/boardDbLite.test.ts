import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import {
  BattleTableDb,
  __setDbForTests,
  getBoard,
  listBoardsLite,
  putBoard,
} from "../boardDb";
import type { SavedBoard } from "@/types/board";

const boardWithBg = (id: string, hasBg: boolean): SavedBoard => ({
  id,
  name: id,
  config: {
    id: `cfg-${id}`,
    name: id,
    size: "60x44",
    widthIn: 60,
    heightIn: 44,
    pxPerInch: 14,
    gridInches: 6,
    rulesEdition: "10ed",
    createdAt: 1,
    updatedAt: 1,
  },
  tokens: [],
  terrain: [],
  background: hasBg
    ? {
        dataUrl: "data:image/png;base64,iVBORw0KGgo=",
        pixelWidth: 100,
        pixelHeight: 100,
        position: { x: 0, y: 0 },
        inchesPerImagePixel: 1,
        opacity: 1,
      }
    : undefined,
  createdAt: 1,
  updatedAt: 1,
});

describe("listBoardsLite + getBoard", () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    __setDbForTests(new BattleTableDb(`battletable-lite-${Math.random()}`));
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("listBoardsLite returns boards without the background field", async () => {
    await putBoard(boardWithBg("a", true));
    await putBoard(boardWithBg("b", false));
    const all = await listBoardsLite();
    expect(all).toHaveLength(2);
    for (const b of all) {
      // background is dropped on the lite projection
      expect("background" in b).toBe(false);
    }
  });

  it("getBoard returns the full record including the background", async () => {
    await putBoard(boardWithBg("a", true));
    const full = await getBoard("a");
    expect(full).toBeDefined();
    expect(full?.background).toBeDefined();
    expect(full?.background?.dataUrl).toContain("base64");
  });

  it("getBoard returns undefined for an unknown id", async () => {
    expect(await getBoard("nope")).toBeUndefined();
  });
});
