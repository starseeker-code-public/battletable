import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSavedBoardsStore } from "@/store/savedBoardsStore";
import { useCanvasStore } from "@/store/canvasStore";
import { useSettingsStore } from "@/store/settingsStore";
import {
  BOARD_SORT_LABEL,
  filterBoardsByName,
  sortBoards,
  type BoardSortKey,
} from "@/lib/boardListing";
import { BoardCard } from "./BoardCard";

const SORT_KEYS: BoardSortKey[] = ["recent", "name", "tokens", "terrain"];

export const BoardsPage = () => {
  const boards = useSavedBoardsStore((s) => s.boards);
  const ready = useSavedBoardsStore((s) => s.ready);
  const error = useSavedBoardsStore((s) => s.error);
  const migratedCount = useSavedBoardsStore((s) => s.migratedCount);
  const removeBoard = useSavedBoardsStore((s) => s.remove);
  const updateBoard = useSavedBoardsStore((s) => s.update);
  const loadFullBoard = useSavedBoardsStore((s) => s.loadFull);
  const loadBoardIntoCanvas = useCanvasStore((s) => s.loadBoard);
  const navigate = useNavigate();

  const sortKey = useSettingsStore((s) => s.boardsSortKey);
  const setSortKey = useSettingsStore((s) => s.setBoardsSortKey);
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const visibleBoards = useMemo(
    () => sortBoards(filterBoardsByName(boards, query), sortKey),
    [boards, query, sortKey],
  );

  const visibleSelectedCount = useMemo(
    () => visibleBoards.reduce((n, b) => n + (selectedIds.has(b.id) ? 1 : 0), 0),
    [visibleBoards, selectedIds],
  );

  const toggleSelected = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAllVisible = useCallback(() => {
    setSelectedIds(new Set(visibleBoards.map((b) => b.id)));
  }, [visibleBoards]);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

  const deleteSelected = useCallback(async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} board${ids.length === 1 ? "" : "s"}?`)) {
      return;
    }
    // Sequential to keep error reporting simple; IndexedDB is fast enough.
    for (const id of ids) await removeBoard(id);
    setSelectedIds(new Set());
  }, [selectedIds, removeBoard]);

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-6 text-slate-200">
      <h1 className="text-lg font-semibold">Saved boards</h1>
      <p className="text-xs text-slate-400">
        Stored in this browser's IndexedDB. Load one to bring it onto the canvas.
      </p>

      {migratedCount > 0 ? (
        <p className="mt-2 text-[11px] text-amber-300">
          Migrated {migratedCount} board{migratedCount === 1 ? "" : "s"} from legacy
          localStorage into IndexedDB.
        </p>
      ) : null}

      {ready && boards.length > 0 ? (
        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          data-testid="boards-controls"
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name…"
            aria-label="Search saved boards"
            className="w-64 rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700 focus:ring-amber-400"
          />
          <label className="flex items-center gap-2 text-xs text-slate-400">
            Sort
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as BoardSortKey)}
              aria-label="Sort saved boards"
              className="rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700"
            >
              {SORT_KEYS.map((k) => (
                <option key={k} value={k}>
                  {BOARD_SORT_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <span className="ml-auto text-[11px] text-slate-500" data-testid="boards-count">
            {visibleBoards.length} of {boards.length}
          </span>
        </div>
      ) : null}

      {selectedIds.size > 0 ? (
        <div
          className="mt-3 flex flex-wrap items-center gap-2 rounded-md bg-slate-800/70 px-3 py-2 text-xs"
          data-testid="boards-bulk-actions"
        >
          <span className="text-slate-300">
            {selectedIds.size} selected
          </span>
          {visibleSelectedCount < visibleBoards.length ? (
            <button
              type="button"
              onClick={selectAllVisible}
              className="rounded bg-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-600"
            >
              Select all visible
            </button>
          ) : null}
          <button
            type="button"
            onClick={clearSelection}
            className="rounded bg-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-600"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => void deleteSelected()}
            className="ml-auto rounded bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-500"
          >
            Delete {selectedIds.size}
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="mt-6 rounded-md bg-red-900/40 p-6 text-sm text-red-200">{error}</div>
      ) : !ready ? (
        <div className="mt-6 rounded-md bg-slate-900/60 p-6 text-sm text-slate-400">
          Loading…
        </div>
      ) : boards.length === 0 ? (
        <div className="mt-6 rounded-md bg-slate-900/60 p-6 text-sm text-slate-400">
          You haven't saved a board yet.
        </div>
      ) : visibleBoards.length === 0 ? (
        <div className="mt-6 rounded-md bg-slate-900/60 p-6 text-sm text-slate-400">
          No boards match "{query}".
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleBoards.map((b) => (
            <BoardCard
              key={b.id}
              board={b}
              selected={selectedIds.has(b.id)}
              onToggleSelected={() => toggleSelected(b.id)}
              onOpen={async () => {
                // Fetch the full record (including the background image) only
                // when the user actually opens this board.
                const full = await loadFullBoard(b.id);
                if (!full) return;
                loadBoardIntoCanvas(
                  full.config,
                  full.tokens,
                  full.terrain,
                  full.background,
                  full.id,
                );
                navigate("/board");
              }}
              onDelete={() => {
                if (window.confirm(`Delete "${b.name}"?`)) void removeBoard(b.id);
              }}
              onRename={(next) => {
                void updateBoard(b.id, {
                  name: next,
                  config: { ...b.config, name: next },
                });
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
};
