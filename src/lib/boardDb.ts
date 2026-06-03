import Dexie, { type Table } from "dexie";
import type { BackgroundImage, SavedBoard } from "@/types/board";

/**
 * IndexedDB-backed persistence for saved boards.
 *
 * Schema v2 splits the (potentially-large) `background` image data URL into a
 * second `backgrounds` table keyed by the board id. The main `boards` table
 * therefore stays cheap to read — listing the Saved-boards page no longer
 * pulls every photo overlay off disk just to render thumbnails. The full
 * record (with background) is reassembled via `getBoard()` only when the
 * user actually opens a board.
 *
 * The v1 → v2 upgrade splits any existing background data URL out of the
 * boards table and into its new home. No data is lost.
 */

interface BoardRecord extends Omit<SavedBoard, "background"> {
  /** Hint flag used in v2+ to know whether to look up a backgrounds row. */
  hasBackground?: boolean;
}

interface BackgroundRecord {
  /** Primary key === board id. */
  id: string;
  data: BackgroundImage;
}

export class BattleTableDb extends Dexie {
  boards!: Table<BoardRecord, string>;
  backgrounds!: Table<BackgroundRecord, string>;

  constructor(dbName = "battletable") {
    super(dbName);
    this.version(1).stores({
      boards: "id, updatedAt",
    });
    this.version(2)
      .stores({
        boards: "id, updatedAt",
        backgrounds: "id",
      })
      .upgrade(async (tx) => {
        const boardsTable = tx.table<SavedBoard & { hasBackground?: boolean }, string>(
          "boards",
        );
        const backgroundsTable = tx.table<BackgroundRecord, string>("backgrounds");
        const all = await boardsTable.toArray();
        for (const board of all) {
          if (board.background) {
            await backgroundsTable.put({ id: board.id, data: board.background });
          }
          // Strip the inline background; flag presence for fast existence checks.
          const { background, ...rest } = board;
          await boardsTable.put({
            ...rest,
            hasBackground: background != null,
          } as BoardRecord);
        }
      });
  }
}

let _db: BattleTableDb | null = null;

export const getDb = (): BattleTableDb => {
  if (!_db) _db = new BattleTableDb();
  return _db;
};

/** Test-only: inject a fresh DB instance (e.g. backed by fake-indexeddb). */
export const __setDbForTests = (db: BattleTableDb | null): void => {
  _db = db;
};

/** Saved-board projection that excludes the (potentially-large) background image. */
export type SavedBoardLite = Omit<SavedBoard, "background"> & {
  hasBackground?: boolean;
};

/**
 * Lightweight listing — the boards table no longer carries the background
 * payload, so this is a pure projection of disk records.
 */
export const listBoardsLite = async (): Promise<SavedBoardLite[]> => {
  return getDb().boards.orderBy("updatedAt").reverse().toArray();
};

/** Full SavedBoard record, re-joined with its background if present. */
export const getBoard = async (id: string): Promise<SavedBoard | undefined> => {
  const db = getDb();
  const board = await db.boards.get(id);
  if (!board) return undefined;
  let background: BackgroundImage | undefined;
  if (board.hasBackground) {
    const row = await db.backgrounds.get(id);
    background = row?.data;
  }
  const { hasBackground: _hb, ...rest } = board;
  return background ? { ...rest, background } : rest;
};

/**
 * Persist a SavedBoard. The background, if any, is written to the
 * backgrounds table; the boards table only stores a presence flag.
 */
export const putBoard = async (board: SavedBoard): Promise<void> => {
  const db = getDb();
  const { background, ...rest } = board;
  await db.transaction("rw", db.boards, db.backgrounds, async () => {
    await db.boards.put({ ...rest, hasBackground: background != null });
    if (background) {
      await db.backgrounds.put({ id: board.id, data: background });
    } else {
      await db.backgrounds.delete(board.id);
    }
  });
};

export const deleteBoard = async (id: string): Promise<void> => {
  const db = getDb();
  await db.transaction("rw", db.boards, db.backgrounds, async () => {
    await db.boards.delete(id);
    await db.backgrounds.delete(id);
  });
};

/**
 * Patch shape for `updateBoardFields`. `background` is intentionally
 * `BackgroundImage | null` (not optional / undefined): callers pass `null`
 * to explicitly clear the background, pass a value to replace it, or omit
 * the key entirely to leave it untouched. Distinguishing absent-from-patch
 * vs nulled is what makes "clear my photo" expressible.
 */
export type BoardUpdatePatch = Partial<Omit<SavedBoard, "background">> & {
  background?: BackgroundImage | null;
};

export const updateBoardFields = async (
  id: string,
  patch: BoardUpdatePatch,
): Promise<void> => {
  const db = getDb();
  const { background, ...rest } = patch;
  await db.transaction("rw", db.boards, db.backgrounds, async () => {
    if (Object.keys(rest).length > 0) {
      await db.boards.update(id, { ...rest, updatedAt: Date.now() });
    }
    // `undefined` means "don't touch"; explicit `null` means "clear".
    if (background === undefined) return;
    if (background) {
      await db.backgrounds.put({ id, data: background });
      await db.boards.update(id, { hasBackground: true });
    } else {
      await db.backgrounds.delete(id);
      await db.boards.update(id, { hasBackground: false });
    }
  });
};

const LEGACY_STORAGE_KEY = "battletable.boards";

interface LegacyShape {
  state?: { boards?: SavedBoard[] };
}

/**
 * One-time migration of any legacy localStorage payload into IndexedDB.
 * Returns the number of records moved. Safe to call on every boot — it
 * no-ops once the legacy key is gone.
 */
export const migrateLegacyLocalStorage = async (): Promise<number> => {
  if (typeof localStorage === "undefined") return 0;
  const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (raw == null) return 0;
  let parsed: LegacyShape;
  try {
    parsed = JSON.parse(raw) as LegacyShape;
  } catch {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return 0;
  }
  const legacyBoards = parsed.state?.boards ?? [];
  if (legacyBoards.length === 0) {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return 0;
  }
  // Use putBoard (not bulkPut) so backgrounds land in the right table.
  for (const board of legacyBoards) await putBoard(board);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
  return legacyBoards.length;
};
