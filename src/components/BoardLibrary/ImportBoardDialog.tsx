import { useState } from "react";
import { useSavedBoardsStore } from "@/store/savedBoardsStore";
import { Dialog } from "@/components/Dialog";

interface Props {
  open: boolean;
  onClose: () => void;
  onImported: (id: string) => void;
}

export const ImportBoardDialog = ({ open, onClose, onImported }: Props) => {
  const importFromJson = useSavedBoardsStore((s) => s.importFromJson);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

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
    <Dialog open={open} onClose={onClose} title="Import board" widthClassName="w-[520px]">
      <div className="px-4 py-3">
        <p className="text-xs text-slate-400">
          Paste a previously exported board, or pick a <code>.btb.json</code> file.
        </p>
        <input
          type="file"
          accept="application/json,.json,.btb.json"
          aria-label="Board JSON file"
          className="mt-2 text-xs text-slate-300"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='{"name":"...","config":{...},"tokens":[...],"terrain":[...]}'
          aria-label="Board JSON"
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
    </Dialog>
  );
};
