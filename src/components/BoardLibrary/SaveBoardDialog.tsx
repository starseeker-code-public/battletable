import { useEffect, useState } from "react";
import { Dialog } from "@/components/Dialog";

interface Props {
  open: boolean;
  defaultName: string;
  onConfirm: (name: string) => void;
  onClose: () => void;
}

export const SaveBoardDialog = ({ open, defaultName, onConfirm, onClose }: Props) => {
  const [name, setName] = useState(defaultName);

  useEffect(() => {
    if (open) setName(defaultName);
  }, [open, defaultName]);

  return (
    <Dialog open={open} onClose={onClose} title="Save board" widthClassName="w-80">
      <div className="px-4 py-3">
        <p className="text-xs text-slate-400">
          Boards are kept in this browser's IndexedDB.
        </p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && name.trim()) {
              onConfirm(name.trim());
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
          <button
            type="button"
            onClick={() => name.trim() && onConfirm(name.trim())}
            className="rounded-md bg-emerald-600 px-3 py-1 text-sm text-white hover:bg-emerald-500"
          >
            Save
          </button>
        </div>
      </div>
    </Dialog>
  );
};
