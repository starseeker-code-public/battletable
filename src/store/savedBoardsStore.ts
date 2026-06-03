import { create } from "zustand";
import { ulid } from "ulid";
import type {
  BackgroundImage,
  BoardConfig,
  SavedBoard,
  Terrain,
  Token,
} from "@/types/board";
import { DEFAULT_RULES_EDITION } from "@/data/rules";
import {
  deleteBoard,
  getBoard,
  listBoardsLite,
  migrateLegacyLocalStorage,
  putBoard,
  updateBoardFields,
  type SavedBoardLite,
} from "@/lib/boardDb";

export interface SavedBoardsStore {
  /**
   * Cached lightweight projection of the IndexedDB contents. Excludes the
   * background-image data URL — that's only fetched when a board is opened
   * (see `loadFull`).
   */
  boards: SavedBoardLite[];
  /** True once the initial load (and one-time localStorage migration) completes. */
  ready: boolean;
  /** Last error from a Dexie call, surfaced for UI. */
  error: string | null;
  /** Number of records migrated from the legacy localStorage payload, if any. */
  migratedCount: number;

  /** Idempotent. Safe to call multiple times. */
  refresh: () => Promise<void>;
  /** Fetch the FULL record for a board id, including its background image. */
  loadFull: (id: string) => Promise<SavedBoard | undefined>;
  save: (
    name: string,
    config: BoardConfig,
    tokens: Token[],
    terrain: Terrain[],
    notes?: string,
    thumbnail?: string,
    background?: BackgroundImage | null,
    /** Tag the new record as the auto-save draft (see SavedBoard.isAutoDraft). */
    isAutoDraft?: boolean,
  ) => Promise<SavedBoard>;
  update: (
    id: string,
    patch: Partial<
      Pick<
        SavedBoard,
        "name" | "notes" | "thumbnail" | "config" | "tokens" | "terrain" | "isAutoDraft"
      >
    > & {
      /**
       * Pass `null` to explicitly clear the saved photo overlay, or a
       * `BackgroundImage` to replace it. Omit to leave whatever's on disk.
       */
      background?: BackgroundImage | null;
    },
  ) => Promise<void>;
  remove: (id: string) => Promise<void>;
  importFromJson: (raw: string) => Promise<SavedBoard | null>;
}

const handleError = (set: (p: Partial<SavedBoardsStore>) => void, e: unknown): void => {
  const message = e instanceof Error ? e.message : String(e);
  set({ error: message });
  // Best-effort visibility — Dexie quota errors are otherwise easy to miss.
  console.error("[savedBoardsStore]", message);
};

const toLite = (board: SavedBoard): SavedBoardLite => {
  const { background, ...rest } = board;
  return { ...rest, hasBackground: background != null };
};

export const useSavedBoardsStore = create<SavedBoardsStore>((set, get) => ({
  boards: [],
  ready: false,
  error: null,
  migratedCount: 0,

  refresh: async () => {
    try {
      const boards = await listBoardsLite();
      set({ boards, ready: true, error: null });
    } catch (e) {
      handleError(set, e);
      set({ ready: true });
    }
  },

  loadFull: async (id) => {
    try {
      return await getBoard(id);
    } catch (e) {
      handleError(set, e);
      return undefined;
    }
  },

  save: async (name, config, tokens, terrain, notes, thumbnail, background, isAutoDraft) => {
    const now = Date.now();
    const board: SavedBoard = {
      id: ulid(),
      name,
      config: { ...config, name },
      tokens: tokens.map((t) => ({ ...t })),
      terrain: terrain.map((t) => ({
        ...t,
        polygon: t.polygon.map((p) => ({ ...p })),
      })),
      background: background ?? undefined,
      notes,
      thumbnail,
      isAutoDraft: isAutoDraft ? true : undefined,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await putBoard(board);
      set({ boards: [toLite(board), ...get().boards], error: null });
    } catch (e) {
      handleError(set, e);
    }
    return board;
  },

  update: async (id, patch) => {
    try {
      await updateBoardFields(id, patch);
      // Patch the cached row in place rather than re-reading the whole
      // boards table. Auto-save calls update() every few seconds, so the
      // round-trip to Dexie added up. Background is omitted from the lite
      // cache (the data URL lives in its own table); we only flip the
      // hasBackground presence flag when the patch touched it.
      const { background, ...restPatch } = patch;
      const now = Date.now();
      set((s) => ({
        boards: s.boards.map((b) => {
          if (b.id !== id) return b;
          const next: SavedBoardLite = { ...b, ...restPatch, updatedAt: now };
          if (background !== undefined) next.hasBackground = background != null;
          return next;
        }),
        error: null,
      }));
    } catch (e) {
      handleError(set, e);
    }
  },

  remove: async (id) => {
    try {
      await deleteBoard(id);
      set({ boards: get().boards.filter((b) => b.id !== id), error: null });
    } catch (e) {
      handleError(set, e);
    }
  },

  importFromJson: async (raw) => {
    try {
      const parsed = JSON.parse(raw) as Partial<SavedBoard>;
      if (!parsed.config || !parsed.tokens || !parsed.terrain) return null;
      const now = Date.now();
      const importedConfig = parsed.config as BoardConfig;
      const migratedConfig: BoardConfig = {
        ...importedConfig,
        rulesEdition: importedConfig.rulesEdition ?? DEFAULT_RULES_EDITION,
      };
      const board: SavedBoard = {
        id: ulid(),
        name: parsed.name ?? "Imported board",
        config: migratedConfig,
        tokens: (parsed.tokens as Token[]).map((t) => ({ ...t })),
        terrain: (parsed.terrain as Terrain[]).map((t) => ({
          ...t,
          polygon: t.polygon.map((p) => ({ ...p })),
        })),
        background: parsed.background ?? undefined,
        notes: parsed.notes,
        thumbnail: parsed.thumbnail,
        createdAt: now,
        updatedAt: now,
      };
      await putBoard(board);
      set({ boards: [toLite(board), ...get().boards], error: null });
      return board;
    } catch (e) {
      handleError(set, e);
      return null;
    }
  },
}));

export const serializeBoard = (board: SavedBoard): string =>
  JSON.stringify(board, null, 2);

/**
 * Run on app boot from main.tsx. Migrates any legacy localStorage payload,
 * then loads the initial snapshot. Errors are surfaced via the store's
 * `error` field rather than thrown.
 */
export const initSavedBoardsStore = async (): Promise<void> => {
  try {
    const migrated = await migrateLegacyLocalStorage();
    if (migrated > 0) {
      useSavedBoardsStore.setState({ migratedCount: migrated });
    }
  } catch (e) {
    console.warn("[savedBoardsStore] legacy migration failed", e);
  }
  await useSavedBoardsStore.getState().refresh();
};
