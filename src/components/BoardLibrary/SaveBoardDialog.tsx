import { useEffect, useState } from "react";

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

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={onClose}
    >
      <div
        className="w-80 rounded-lg border border-slate-700 bg-slate-900 p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-sm font-semibold text-slate-100">Save board</h2>
        <p className="mt-1 text-xs text-slate-400">
          Boards are kept in this browser's local storage.
        </p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && name.trim()) {
              onConfirm(name.trim());
            }
          }}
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
    </div>
  );
};
