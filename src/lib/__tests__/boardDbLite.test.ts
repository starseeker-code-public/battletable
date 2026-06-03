import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import {
  BattleTableDb,
  __setDbForTests,
  deleteBoard,
  getBoard,
  getDb,
  listBoardsLite,
  migrateLegacyLocalStorage,
  putBoard,
  updateBoardFields,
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

describe("schema v2 — split backgrounds table", () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    __setDbForTests(new BattleTableDb(`battletable-lite-${Math.random()}`));
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("listBoardsLite never includes inline background data URLs", async () => {
    await putBoard(boardWithBg("a", true));
    await putBoard(boardWithBg("b", false));
    const all = await listBoardsLite();
    expect(all).toHaveLength(2);
    for (const b of all) {
      expect((b as { background?: unknown }).background).toBeUndefined();
    }
    const withBg = all.find((b) => b.id === "a");
    const withoutBg = all.find((b) => b.id === "b");
    expect(withBg?.hasBackground).toBe(true);
    expect(withoutBg?.hasBackground).toBe(false);
  });

  it("backgrounds live in their own table so the boards row stays small", async () => {
    await putBoard(boardWithBg("a", true));
    const db = getDb();
    const row = await db.boards.get("a");
    expect(row).toBeDefined();
    expect((row as { background?: unknown }).background).toBeUndefined();
    expect(row?.hasBackground).toBe(true);
    const bg = await db.backgrounds.get("a");
    expect(bg?.data.dataUrl).toContain("base64");
  });

  it("getBoard re-joins the background payload", async () => {
    await putBoard(boardWithBg("a", true));
    const full = await getBoard("a");
    expect(full?.background?.dataUrl).toContain("base64");
    expect((full as { hasBackground?: unknown }).hasBackground).toBeUndefined();
  });

  it("getBoard returns the board without background when none was saved", async () => {
    await putBoard(boardWithBg("b", false));
    const full = await getBoard("b");
    expect(full).toBeDefined();
    expect(full?.background).toBeUndefined();
  });

  it("getBoard returns undefined for an unknown id", async () => {
    expect(await getBoard("nope")).toBeUndefined();
  });

  it("deleteBoard removes from both tables", async () => {
    await putBoard(boardWithBg("a", true));
    await deleteBoard("a");
    const db = getDb();
    expect(await db.boards.get("a")).toBeUndefined();
    expect(await db.backgrounds.get("a")).toBeUndefined();
  });

  it("updateBoardFields without a background field leaves the existing one intact", async () => {
    await putBoard(boardWithBg("a", true));
    await updateBoardFields("a", { name: "renamed" });
    const full = await getBoard("a");
    expect(full?.name).toBe("renamed");
    expect(full?.background).toBeDefined();
  });

  it("updateBoardFields with background:null clears it", async () => {
    await putBoard(boardWithBg("a", true));
    // The new BoardUpdatePatch type accepts `null` directly — no cast needed.
    await updateBoardFields("a", { background: null });
    const full = await getBoard("a");
    expect(full?.background).toBeUndefined();
  });
});

describe("migrateLegacyLocalStorage (schema v2 aware)", () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    __setDbForTests(new BattleTableDb(`battletable-migrate-${Math.random()}`));
    localStorage.clear();
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("migrated boards with backgrounds land in the split tables", async () => {
    const legacy = { state: { boards: [boardWithBg("a", true)] } };
    localStorage.setItem("battletable.boards", JSON.stringify(legacy));
    const count = await migrateLegacyLocalStorage();
    expect(count).toBe(1);
    const full = await getBoard("a");
    expect(full?.background).toBeDefined();
  });
});
