import Dexie, { type Table } from "dexie";
import type { SavedBoard } from "@/types/board";

/**
 * IndexedDB-backed persistence for saved boards. Replaces the localStorage
 * implementation we used in Phases 1-4 — localStorage's ~5 MB origin quota
 * is too tight once a board carries a calibrated photo overlay.
 *
 * Schema is deliberately minimal: a single `boards` object store keyed by
 * `id`, with `updatedAt` indexed for "most recent first" ordering.
 */
export class BattleTableDb extends Dexie {
  boards!: Table<SavedBoard, string>;

  constructor(dbName = "battletable") {
    super(dbName);
    this.version(1).stores({
      boards: "id, updatedAt",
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

export const listBoards = async (): Promise<SavedBoard[]> => {
  const all = await getDb().boards.orderBy("updatedAt").reverse().toArray();
  return all;
};

/** Saved-board projection that excludes the (potentially-large) background image. */
export type SavedBoardLite = Omit<SavedBoard, "background">;

/**
 * Lightweight listing used by the Saved-boards page and the Load dialog. Drops
 * the `background` data URL (which can be ~1 MB per board) so we don't haul
 * megabytes of image data into memory just to render a thumbnail grid. The
 * full record is fetched via `getBoard()` only when the user opens a board.
 */
export const listBoardsLite = async (): Promise<SavedBoardLite[]> => {
  const all = await listBoards();
  return all.map(({ background: _bg, ...rest }) => rest);
};

export const getBoard = async (id: string): Promise<SavedBoard | undefined> => {
  return getDb().boards.get(id);
};

export const putBoard = async (board: SavedBoard): Promise<void> => {
  await getDb().boards.put(board);
};

export const deleteBoard = async (id: string): Promise<void> => {
  await getDb().boards.delete(id);
};

export const updateBoardFields = async (
  id: string,
  patch: Partial<SavedBoard>,
): Promise<void> => {
  // Dexie's `update` accepts a partial; we also bump updatedAt for ordering.
  await getDb().boards.update(id, { ...patch, updatedAt: Date.now() });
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
    // garbage payload — drop it
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return 0;
  }
  const legacyBoards = parsed.state?.boards ?? [];
  if (legacyBoards.length === 0) {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return 0;
  }
  await getDb().boards.bulkPut(legacyBoards);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
  return legacyBoards.length;
};
