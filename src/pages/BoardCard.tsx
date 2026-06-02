import { useEffect, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import type { SavedBoard } from "@/types/board";

interface Props {
  board: SavedBoard;
  selected?: boolean;
  onToggleSelected?: () => void;
  onOpen: () => void;
  onDelete: () => void;
  onRename: (newName: string) => void;
}

export const BoardCard = ({
  board,
  selected,
  onToggleSelected,
  onOpen,
  onDelete,
  onRename,
}: Props) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(board.name);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the draft in sync if the board is renamed externally (e.g. by sync).
  useEffect(() => {
    if (!editing) setDraft(board.name);
  }, [board.name, editing]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    const next = draft.trim();
    if (next.length > 0 && next !== board.name) {
      onRename(next);
    } else {
      setDraft(board.name);
    }
    setEditing(false);
  };

  const cancel = () => {
    setDraft(board.name);
    setEditing(false);
  };

  return (
    <li
      className={[
        "relative rounded-lg border bg-slate-900/60 p-3",
        selected ? "border-amber-500" : "border-slate-800",
      ].join(" ")}
      data-testid="board-card"
      data-board-name={board.name}
      data-selected={selected ? "true" : "false"}
    >
      {onToggleSelected ? (
        <label className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-slate-300">
          <input
            type="checkbox"
            checked={!!selected}
            onChange={onToggleSelected}
            aria-label={`Select ${board.name}`}
            className="accent-amber-500"
          />
        </label>
      ) : null}
      {board.thumbnail ? (
        <img
          src={board.thumbnail}
          alt=""
          className="mb-2 aspect-4/3 w-full rounded border border-slate-800 object-cover"
        />
      ) : (
        <div className="mb-2 flex aspect-4/3 w-full items-center justify-center rounded bg-slate-800 text-xs text-slate-500">
          no preview
        </div>
      )}

      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Escape") {
              e.preventDefault();
              cancel();
            }
          }}
          aria-label={`Rename ${board.name}`}
          className="w-full rounded-md bg-slate-800 px-2 py-1 text-sm font-semibold text-slate-100 outline-none ring-1 ring-amber-400"
        />
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Rename ${board.name}`}
          title="Click to rename"
          className="block w-full truncate rounded-sm text-left text-sm font-semibold text-slate-100 hover:text-amber-300"
        >
          {board.name}
        </button>
      )}

      <div className="text-[11px] text-slate-400">
        {board.config.widthIn}×{board.config.heightIn} · {board.tokens.length} tokens ·{" "}
        {board.terrain.length} terrain
      </div>
      <div className="text-[11px] text-slate-500">
        saved {formatDistanceToNow(board.updatedAt, { addSuffix: true })}
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={onOpen}
          className="flex-1 rounded-md bg-sky-600 px-2 py-1 text-xs text-white hover:bg-sky-500"
        >
          Open
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded-md bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-500"
        >
          Delete
        </button>
      </div>
    </li>
  );
};
