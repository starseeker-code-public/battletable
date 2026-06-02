import { useCallback, useEffect, useMemo, useState } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import { useSettingsStore } from "@/store/settingsStore";
import {
  createMockRosterClient,
  createRosterClient,
  deployListToTokens,
  type RosterClient,
  type RosterListIndexEntry,
} from "@/lib/rosterApi";
import { FACTION_NAMES } from "@/lib/theme";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const RosterImportDialog = ({ open, onClose }: Props) => {
  const boardConfig = useCanvasStore((s) => s.boardConfig);
  const appendTokens = useCanvasStore((s) => s.appendTokens);

  const host = useSettingsStore((s) => s.rosterHost);
  const token = useSettingsStore((s) => s.rosterToken);
  const useMock = useSettingsStore((s) => s.useMockRoster);

  const clientResult = useMemo<
    | { kind: "ok"; client: RosterClient }
    | { kind: "error"; message: string }
  >(() => {
    if (useMock || host.trim() === "") {
      return { kind: "ok", client: createMockRosterClient() };
    }
    try {
      return { kind: "ok", client: createRosterClient(host, { token }) };
    } catch (e) {
      return { kind: "error", message: e instanceof Error ? e.message : String(e) };
    }
  }, [useMock, host, token]);

  const [lists, setLists] = useState<RosterListIndexEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [side, setSide] = useState<"blue" | "red">("blue");

  useEffect(() => {
    if (!open) return;
    if (clientResult.kind === "error") {
      setError(`Roster host is invalid — ${clientResult.message}`);
      setLists([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    clientResult.client
      .listLists()
      .then((next) => {
        if (!cancelled) setLists(next);
      })
      .catch((e) => {
        if (!cancelled) {
          const message = e instanceof Error ? e.message : String(e);
          setError(`Could not reach Roster — ${message}`);
          setLists([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, clientResult]);

  const handleImport = useCallback(
    async (id: string) => {
      if (clientResult.kind === "error") return;
      setBusyId(id);
      setError(null);
      try {
        const list = await clientResult.client.getList(id);
        const tokens = deployListToTokens(list, boardConfig.id, {
          boardWidthIn: boardConfig.widthIn,
          boardHeightIn: boardConfig.heightIn,
          side,
        });
        appendTokens(tokens);
        onClose();
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        setError(`Failed to import list — ${message}`);
      } finally {
        setBusyId(null);
      }
    },
    [clientResult, boardConfig, side, appendTokens, onClose],
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={onClose}
    >
      <div
        className="max-h-[80vh] w-[520px] overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
          <h2 className="text-sm font-semibold text-slate-100">Import from Roster</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 px-4 py-3 text-sm">
          <p className="text-xs text-slate-400">
            {useMock || host.trim() === ""
              ? "Showing sample PP4 Roster lists (configure a host in Settings to fetch live)."
              : `Connected to ${host}`}
          </p>

          <div>
            <span className="text-xs text-slate-400">Deploy on side</span>
            <div className="mt-1 flex gap-2">
              <button
                type="button"
                onClick={() => setSide("blue")}
                className={[
                  "flex-1 rounded-md px-2 py-1 text-xs uppercase tracking-wider",
                  side === "blue"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700",
                ].join(" ")}
              >
                Blue (top edge)
              </button>
              <button
                type="button"
                onClick={() => setSide("red")}
                className={[
                  "flex-1 rounded-md px-2 py-1 text-xs uppercase tracking-wider",
                  side === "red"
                    ? "bg-red-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700",
                ].join(" ")}
              >
                Red (bottom edge)
              </button>
            </div>
          </div>

          {loading ? (
            <p className="rounded-md bg-slate-800/60 p-3 text-xs text-slate-400">
              Loading lists…
            </p>
          ) : error ? (
            <p className="rounded-md bg-red-900/40 p-3 text-xs text-red-200">{error}</p>
          ) : lists.length === 0 ? (
            <p className="rounded-md bg-slate-800/60 p-3 text-xs text-slate-400">
              No lists found.
            </p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {lists.map((l) => (
                <li
                  key={l.id}
                  className="flex items-center justify-between gap-3 rounded-md bg-slate-800/60 p-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-100">
                      {l.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {FACTION_NAMES[l.faction]}
                      {l.points != null ? ` · ${l.points} pts` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleImport(l.id)}
                    disabled={busyId !== null}
                    className="rounded-md bg-emerald-600 px-3 py-1 text-xs text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {busyId === l.id ? "Importing…" : "Import"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
