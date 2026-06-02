import type { SavedBoard } from "@/types/board";

export type BoardSortKey = "recent" | "name" | "tokens" | "terrain";

export const BOARD_SORT_LABEL: Record<BoardSortKey, string> = {
  recent: "Most recent",
  name: "Name (A→Z)",
  tokens: "Token count",
  terrain: "Terrain count",
};

/** Case-insensitive substring match on name. Empty query returns the input. */
export const filterBoardsByName = (
  boards: readonly SavedBoard[],
  query: string,
): SavedBoard[] => {
  const q = query.trim().toLowerCase();
  if (q === "") return [...boards];
  return boards.filter((b) => b.name.toLowerCase().includes(q));
};

const compareName = (a: SavedBoard, b: SavedBoard): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true });

const compareRecent = (a: SavedBoard, b: SavedBoard): number => b.updatedAt - a.updatedAt;

/** Returns a *new* array sorted by the given key. Stable on ties (uses Array.sort). */
export const sortBoards = (
  boards: readonly SavedBoard[],
  key: BoardSortKey,
): SavedBoard[] => {
  const out = [...boards];
  switch (key) {
    case "recent":
      out.sort(compareRecent);
      break;
    case "name":
      out.sort(compareName);
      break;
    case "tokens":
      // Highest count first; tie-break by recency.
      out.sort((a, b) => b.tokens.length - a.tokens.length || compareRecent(a, b));
      break;
    case "terrain":
      out.sort((a, b) => b.terrain.length - a.terrain.length || compareRecent(a, b));
      break;
  }
  return out;
};
