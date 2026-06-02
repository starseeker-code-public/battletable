import { useSavedBoardsStore } from "@/store/savedBoardsStore";
import { formatDistanceToNow } from "date-fns";

interface Props {
  open: boolean;
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const LoadBoardDialog = ({ open, onLoad, onDelete, onClose }: Props) => {
  const boards = useSavedBoardsStore((s) => s.boards);
  const ready = useSavedBoardsStore((s) => s.ready);
  const error = useSavedBoardsStore((s) => s.error);
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={onClose}
    >
      <div
        className="max-h-[80vh] w-[480px] overflow-y-auto rounded-lg border border-slate-700 bg-slate-900 p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">Saved boards</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        {error ? (
          <p className="mt-4 rounded-md bg-red-900/40 p-3 text-xs text-red-200">
            {error}
          </p>
        ) : !ready ? (
          <p className="mt-4 rounded-md bg-slate-800/60 p-3 text-xs text-slate-400">
            Loading saved boards…
          </p>
        ) : boards.length === 0 ? (
          <p className="mt-4 rounded-md bg-slate-800/60 p-3 text-xs text-slate-400">
            No boards saved yet. Build a layout and hit Save in the toolbar.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {boards.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-3 rounded-md bg-slate-800/60 p-2"
              >
                {b.thumbnail ? (
                  <img
                    src={b.thumbnail}
                    alt=""
                    className="h-12 w-16 rounded border border-slate-700 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-16 items-center justify-center rounded bg-slate-700 text-[10px] text-slate-400">
                    no preview
                  </div>
                )}
                <div className="flex-1 overflow-hidden">
                  <div className="truncate text-sm font-semibold text-slate-100">
                    {b.name}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {b.config.widthIn}×{b.config.heightIn} · {b.tokens.length} tokens ·{" "}
                    {b.terrain.length} terrain · saved{" "}
                    {formatDistanceToNow(b.updatedAt, { addSuffix: true })}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onLoad(b.id)}
                    className="rounded-md bg-sky-600 px-2 py-1 text-xs text-white hover:bg-sky-500"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(b.id)}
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
    </div>
  );
};
