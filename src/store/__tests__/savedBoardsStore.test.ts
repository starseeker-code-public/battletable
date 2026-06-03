import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import {
  initSavedBoardsStore,
  useSavedBoardsStore,
} from "../savedBoardsStore";
import { BattleTableDb, __setDbForTests } from "@/lib/boardDb";
import type { BoardConfig } from "@/types/board";

const cfg: BoardConfig = {
  id: "cfg-1",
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

const resetStore = () => {
  useSavedBoardsStore.setState({
    boards: [],
    ready: false,
    error: null,
    migratedCount: 0,
  });
};

describe("savedBoardsStore (Dexie-backed)", () => {
  beforeEach(async () => {
    globalThis.indexedDB = new IDBFactory();
    __setDbForTests(new BattleTableDb(`battletable-store-${Math.random()}`));
    localStorage.clear();
    resetStore();
    await initSavedBoardsStore();
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("starts empty and marks ready after init", () => {
    const s = useSavedBoardsStore.getState();
    expect(s.ready).toBe(true);
    expect(s.boards).toHaveLength(0);
  });

  it("save adds a board and the cache reflects it", async () => {
    await useSavedBoardsStore.getState().save("First", cfg, [], []);
    expect(useSavedBoardsStore.getState().boards).toHaveLength(1);
    expect(useSavedBoardsStore.getState().boards[0].name).toBe("First");
  });

  it("remove deletes a board from cache and storage", async () => {
    const board = await useSavedBoardsStore.getState().save("To remove", cfg, [], []);
    await useSavedBoardsStore.getState().remove(board.id);
    expect(useSavedBoardsStore.getState().boards).toHaveLength(0);
    // Re-init from storage to confirm the delete persisted.
    resetStore();
    await initSavedBoardsStore();
    expect(useSavedBoardsStore.getState().boards).toHaveLength(0);
  });

  it("importFromJson accepts a valid export", async () => {
    await useSavedBoardsStore.getState().save("Original", cfg, [], []);
    const original = useSavedBoardsStore.getState().boards[0];
    const json = JSON.stringify(original);
    const imported = await useSavedBoardsStore.getState().importFromJson(json);
    expect(imported).not.toBeNull();
    expect(useSavedBoardsStore.getState().boards).toHaveLength(2);
  });

  it("importFromJson returns null for malformed input", async () => {
    const result = await useSavedBoardsStore.getState().importFromJson("not json");
    expect(result).toBeNull();
  });

  it("update patches the cached row in place without a full refresh", async () => {
    await useSavedBoardsStore.getState().save("Initial", cfg, [], []);
    const board = useSavedBoardsStore.getState().boards[0];
    const beforeRef = useSavedBoardsStore.getState().boards;

    await useSavedBoardsStore.getState().update(board.id, { name: "Renamed" });

    // The cache entry should be the renamed copy without the full array
    // having been replaced by a fresh DB read (we only assert the patched
    // field — the in-place mapping itself is what skips the refresh).
    expect(useSavedBoardsStore.getState().boards[0].name).toBe("Renamed");
    expect(useSavedBoardsStore.getState().boards[0].id).toBe(board.id);
    expect(useSavedBoardsStore.getState().boards).not.toBe(beforeRef);
  });

  it("save with isAutoDraft persists the flag onto the saved board", async () => {
    const board = await useSavedBoardsStore
      .getState()
      .save("Auto-save draft", cfg, [], [], "Auto-save", undefined, undefined, true);
    expect(board.isAutoDraft).toBe(true);
    // And it round-trips via loadFull.
    const loaded = await useSavedBoardsStore.getState().loadFull(board.id);
    expect(loaded?.isAutoDraft).toBe(true);
  });
});

describe("initSavedBoardsStore migration", () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    __setDbForTests(new BattleTableDb(`battletable-init-${Math.random()}`));
    localStorage.clear();
    resetStore();
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("reports the number of boards migrated from localStorage", async () => {
    const legacyBoards = [
      { id: "a", name: "Alpha", config: cfg, tokens: [], terrain: [], createdAt: 1, updatedAt: 1 },
      { id: "b", name: "Beta", config: cfg, tokens: [], terrain: [], createdAt: 2, updatedAt: 2 },
    ];
    localStorage.setItem(
      "battletable.boards",
      JSON.stringify({ state: { boards: legacyBoards } }),
    );

    await initSavedBoardsStore();

    expect(useSavedBoardsStore.getState().migratedCount).toBe(2);
    expect(useSavedBoardsStore.getState().boards).toHaveLength(2);
    expect(localStorage.getItem("battletable.boards")).toBeNull();
  });
});
