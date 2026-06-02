import { useEffect, useState } from "react";
import { Dialog } from "@/components/Dialog";

export interface SaveConfirmArgs {
  name: string;
  /**
   * When non-null, the user chose to update the existing saved board with
   * that id rather than create a new entry.
   */
  updateId: string | null;
}

interface Props {
  open: boolean;
  defaultName: string;
  /** Name of the board currently loaded from disk (shown next to "Update"). */
  sourceName?: string | null;
  /** id of the loaded source board; enables the "Update" path. */
  sourceId?: string | null;
  onConfirm: (args: SaveConfirmArgs) => void;
  onClose: () => void;
}

export const SaveBoardDialog = ({
  open,
  defaultName,
  sourceName,
  sourceId,
  onConfirm,
  onClose,
}: Props) => {
  const [name, setName] = useState(defaultName);

  useEffect(() => {
    if (open) setName(defaultName);
  }, [open, defaultName]);

  const trimmed = name.trim();
  const canSave = trimmed.length > 0;

  return (
    <Dialog open={open} onClose={onClose} title="Save board" widthClassName="w-96">
      <div className="px-4 py-3">
        <p className="text-xs text-slate-400">
          {sourceId
            ? "Update the loaded board in place, or save the current state as a new board."
            : "Boards are kept in this browser's IndexedDB."}
        </p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && canSave) {
              onConfirm({ name: trimmed, updateId: null });
            }
          }}
          aria-label="Board name"
          className="mt-3 w-full rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700 focus:ring-amber-400"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-800 px-3 py-1 text-sm text-slate-200 hover:bg-slate-700"
          >
            Cancel
          </button>
          {sourceId ? (
            <button
              type="button"
              onClick={() => onConfirm({ name: trimmed, updateId: sourceId })}
              disabled={!canSave}
              className="rounded-md bg-sky-600 px-3 py-1 text-sm text-white hover:bg-sky-500 disabled:opacity-50"
              title={
                sourceName ? `Update "${sourceName}"` : "Update the currently loaded board"
              }
            >
              Update existing
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onConfirm({ name: trimmed, updateId: null })}
            disabled={!canSave}
            className="rounded-md bg-emerald-600 px-3 py-1 text-sm text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {sourceId ? "Save as new" : "Save"}
          </button>
        </div>
      </div>
    </Dialog>
  );
};
