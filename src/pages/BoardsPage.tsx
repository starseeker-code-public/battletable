import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSavedBoardsStore } from "@/store/savedBoardsStore";
import { useCanvasStore } from "@/store/canvasStore";
import { formatDistanceToNow } from "date-fns";
import {
  BOARD_SORT_LABEL,
  filterBoardsByName,
  sortBoards,
  type BoardSortKey,
} from "@/lib/boardListing";

const SORT_KEYS: BoardSortKey[] = ["recent", "name", "tokens", "terrain"];

export const BoardsPage = () => {
  const boards = useSavedBoardsStore((s) => s.boards);
  const ready = useSavedBoardsStore((s) => s.ready);
  const error = useSavedBoardsStore((s) => s.error);
  const migratedCount = useSavedBoardsStore((s) => s.migratedCount);
  const removeBoard = useSavedBoardsStore((s) => s.remove);
  const loadBoardIntoCanvas = useCanvasStore((s) => s.loadBoard);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<BoardSortKey>("recent");

  const visibleBoards = useMemo(
    () => sortBoards(filterBoardsByName(boards, query), sortKey),
    [boards, query, sortKey],
  );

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
            <li key={b.id} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              {b.thumbnail ? (
                <img
                  src={b.thumbnail}
                  alt=""
                  className="mb-2 aspect-4/3 w-full rounded border border-slate-800 object-cover"
                />
              ) : (
                <div className="mb-2 flex aspect-4/3 w-full items-center justify-center rounded bg-slate-800 text-xs text-slate-500">
                  no preview
                </div>
              )}
              <div className="text-sm font-semibold text-slate-100">{b.name}</div>
              <div className="text-[11px] text-slate-400">
                {b.config.widthIn}×{b.config.heightIn} · {b.tokens.length} tokens ·{" "}
                {b.terrain.length} terrain
              </div>
              <div className="text-[11px] text-slate-500">
                saved {formatDistanceToNow(b.updatedAt, { addSuffix: true })}
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    loadBoardIntoCanvas(b.config, b.tokens, b.terrain, b.background, b.id);
                    navigate("/board");
                  }}
                  className="flex-1 rounded-md bg-sky-600 px-2 py-1 text-xs text-white hover:bg-sky-500"
                >
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete "${b.name}"?`)) void removeBoard(b.id);
                  }}
                  className="rounded-md bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-500"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
