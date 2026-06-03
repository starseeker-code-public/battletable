import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import {
  BattleTableDb,
  __setDbForTests,
  deleteBoard,
  listBoardsLite,
  migrateLegacyLocalStorage,
  putBoard,
  updateBoardFields,
} from "../boardDb";
import type { SavedBoard } from "@/types/board";

const makeBoard = (id: string, name: string, updatedAt: number): SavedBoard => ({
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
  tokens: [],
  terrain: [],
  createdAt: updatedAt,
  updatedAt,
});

describe("boardDb (Dexie + fake-indexeddb)", () => {
  beforeEach(() => {
    // Fresh IDB factory per test so writes don't leak between tests.
    globalThis.indexedDB = new IDBFactory();
    __setDbForTests(new BattleTableDb(`battletable-test-${Math.random()}`));
    localStorage.clear();
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("putBoard + listBoardsLite round-trip a record", async () => {
    await putBoard(makeBoard("a", "Alpha", 100));
    const all = await listBoardsLite();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe("a");
    expect(all[0].name).toBe("Alpha");
  });

  it("listBoardsLite returns most-recent-first", async () => {
    await putBoard(makeBoard("a", "Alpha", 100));
    await putBoard(makeBoard("b", "Beta", 300));
    await putBoard(makeBoard("c", "Gamma", 200));
    const all = await listBoardsLite();
    expect(all.map((b) => b.id)).toEqual(["b", "c", "a"]);
  });

  it("deleteBoard removes the row", async () => {
    await putBoard(makeBoard("a", "Alpha", 100));
    await deleteBoard("a");
    expect(await listBoardsLite()).toHaveLength(0);
  });

  it("updateBoardFields bumps updatedAt for ordering", async () => {
    await putBoard(makeBoard("a", "Alpha", 100));
    await putBoard(makeBoard("b", "Beta", 200));
    // Update Alpha — its bumped updatedAt should put it on top.
    await updateBoardFields("a", { name: "Alpha v2" });
    const all = await listBoardsLite();
    expect(all[0].id).toBe("a");
    expect(all[0].name).toBe("Alpha v2");
  });
});

describe("migrateLegacyLocalStorage", () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    __setDbForTests(new BattleTableDb(`battletable-migrate-${Math.random()}`));
    localStorage.clear();
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("returns 0 and is a no-op when no legacy payload exists", async () => {
    expect(await migrateLegacyLocalStorage()).toBe(0);
    expect(await listBoardsLite()).toHaveLength(0);
  });

  it("moves legacy boards into IndexedDB and clears the key", async () => {
    const legacy = {
      state: {
        boards: [makeBoard("a", "Alpha", 100), makeBoard("b", "Beta", 200)],
      },
    };
    localStorage.setItem("battletable.boards", JSON.stringify(legacy));
    const migrated = await migrateLegacyLocalStorage();
    expect(migrated).toBe(2);
    expect(localStorage.getItem("battletable.boards")).toBeNull();
    const all = await listBoardsLite();
    expect(all).toHaveLength(2);
  });

  it("drops a garbage legacy payload safely", async () => {
    localStorage.setItem("battletable.boards", "not json");
    expect(await migrateLegacyLocalStorage()).toBe(0);
    expect(localStorage.getItem("battletable.boards")).toBeNull();
  });

  it("handles an empty legacy boards array", async () => {
    localStorage.setItem(
      "battletable.boards",
      JSON.stringify({ state: { boards: [] } }),
    );
    expect(await migrateLegacyLocalStorage()).toBe(0);
    expect(localStorage.getItem("battletable.boards")).toBeNull();
  });
});
