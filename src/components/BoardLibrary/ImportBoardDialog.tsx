import { useState } from "react";
import { useSavedBoardsStore } from "@/store/savedBoardsStore";

interface Props {
  open: boolean;
  onClose: () => void;
  onImported: (id: string) => void;
}

export const ImportBoardDialog = ({ open, onClose, onImported }: Props) => {
  const importFromJson = useSavedBoardsStore((s) => s.importFromJson);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleFile = async (file: File) => {
    const raw = await file.text();
    setText(raw);
  };

  const handleImport = async () => {
    const board = await importFromJson(text);
    if (!board) {
      setError("Could not parse the JSON. Expected an exported BattleTable board.");
      return;
    }
    setError(null);
    setText("");
    onImported(board.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={onClose}
    >
      <div
        className="w-[520px] rounded-lg border border-slate-700 bg-slate-900 p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-sm font-semibold text-slate-100">Import board</h2>
        <p className="mt-1 text-xs text-slate-400">
          Paste a previously exported board, or pick a <code>.btb.json</code> file.
        </p>
        <input
          type="file"
          accept="application/json,.json,.btb.json"
          className="mt-2 text-xs text-slate-300"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='{"name":"...","config":{...},"tokens":[...],"terrain":[...]}'
          className="mt-2 h-40 w-full resize-none rounded-md bg-slate-800 p-2 font-mono text-xs text-slate-100 ring-1 ring-slate-700"
        />
        {error ? <div className="mt-2 text-xs text-red-300">{error}</div> : null}
        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-800 px-3 py-1 text-sm text-slate-200 hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleImport()}
            disabled={!text.trim()}
            className="rounded-md bg-emerald-600 px-3 py-1 text-sm text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            Import
          </button>
        </div>
      </div>
    </div>
  );
};
