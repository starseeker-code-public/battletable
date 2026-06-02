import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { ulid } from "ulid";
import type {
  BackgroundImage,
  BoardConfig,
  SavedBoard,
  Terrain,
  Token,
} from "@/types/board";
import { DEFAULT_RULES_EDITION } from "@/data/rules";

const STORAGE_KEY = "battletable.boards";

export interface SavedBoardsStore {
  boards: SavedBoard[];
  save: (
    name: string,
    config: BoardConfig,
    tokens: Token[],
    terrain: Terrain[],
    notes?: string,
    thumbnail?: string,
    background?: BackgroundImage | null,
  ) => SavedBoard;
  update: (
    id: string,
    patch: Partial<Pick<SavedBoard, "name" | "notes" | "thumbnail" | "config" | "tokens" | "terrain">>,
  ) => void;
  remove: (id: string) => void;
  importFromJson: (raw: string) => SavedBoard | null;
}

export const useSavedBoardsStore = create<SavedBoardsStore>()(
  persist(
    (set, get) => ({
      boards: [],
      save: (name, config, tokens, terrain, notes, thumbnail, background) => {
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
          createdAt: now,
          updatedAt: now,
        };
        set({ boards: [board, ...get().boards] });
        return board;
      },
      update: (id, patch) => {
        set({
          boards: get().boards.map((b) =>
            b.id === id ? { ...b, ...patch, updatedAt: Date.now() } : b,
          ),
        });
      },
      remove: (id) => set({ boards: get().boards.filter((b) => b.id !== id) }),
      importFromJson: (raw) => {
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
          set({ boards: [board, ...get().boards] });
          return board;
        } catch {
          return null;
        }
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

export const serializeBoard = (board: SavedBoard): string =>
  JSON.stringify(board, null, 2);
