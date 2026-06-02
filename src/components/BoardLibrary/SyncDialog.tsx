import { useCallback, useState } from "react";
import { useSyncStore } from "@/store/syncStore";
import { connect, disconnect } from "@/lib/syncClient";

interface Props {
  open: boolean;
  onClose: () => void;
}

const STATUS_BADGE = {
  disconnected: { tone: "bg-slate-700 text-slate-200", label: "Disconnected" },
  connecting: { tone: "bg-amber-500 text-slate-900", label: "Connecting…" },
  connected: { tone: "bg-emerald-600 text-white", label: "Connected" },
  error: { tone: "bg-red-600 text-white", label: "Error" },
} as const;

export const SyncDialog = ({ open, onClose }: Props) => {
  const status = useSyncStore((s) => s.status);
  const errorMessage = useSyncStore((s) => s.errorMessage);
  const lastUrl = useSyncStore((s) => s.lastUrl);
  const displayName = useSyncStore((s) => s.displayName);
  const peers = useSyncStore((s) => s.peers);
  const selfId = useSyncStore((s) => s.selfId);
  const setDisplayName = useSyncStore((s) => s.setDisplayName);

  const [url, setUrl] = useState(lastUrl || "ws://localhost:5180/room/local");
  const [name, setName] = useState(displayName);

  const handleConnect = useCallback(() => {
    setDisplayName(name);
    void connect(url, name);
  }, [name, url, setDisplayName]);

  if (!open) return null;

  const badge = STATUS_BADGE[status];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-[520px] flex-col overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
          <h2 className="text-sm font-semibold text-slate-100">Multiplayer</h2>
          <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${badge.tone}`}>
            {badge.label}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-2 text-slate-400 hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-4 py-3 text-sm">
          <p className="text-xs text-slate-400">
            Connect to a BattleTable relay to plan deployment with a remote opponent. The
            tiny relay server in <code>tools/sync-server.js</code> just broadcasts messages
            between peers in the same room.
          </p>

          <label className="block">
            <span className="text-xs text-slate-400">Relay URL</span>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="wss://your-relay.example.com/room/your-room-id"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700 focus:ring-amber-400"
            />
          </label>

          <label className="block">
            <span className="text-xs text-slate-400">Your name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700 focus:ring-amber-400"
            />
          </label>

          {errorMessage ? (
            <div className="rounded-md bg-red-900/40 p-2 text-xs text-red-200">
              {errorMessage}
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            {status === "connected" || status === "connecting" ? (
              <button
                type="button"
                onClick={() => disconnect()}
                className="rounded-md bg-slate-700 px-3 py-1 text-xs text-slate-200 hover:bg-slate-600"
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnect}
                disabled={!url.trim() || !name.trim()}
                className="rounded-md bg-emerald-600 px-3 py-1 text-xs text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                Connect
              </button>
            )}
          </div>

          {peers.length > 0 ? (
            <div className="rounded-md bg-slate-800/60 p-2">
              <div className="text-xs font-semibold text-slate-200">
                In room ({peers.length})
              </div>
              <ul className="mt-1 space-y-1 text-xs">
                {peers.map((p) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        p.id === selfId ? "bg-amber-400" : "bg-emerald-400"
                      }`}
                    />
                    <span className="truncate text-slate-200">
                      {p.displayName}
                      {p.id === selfId ? " (you)" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <details className="rounded-md bg-slate-800/40 p-2 text-xs text-slate-400">
            <summary className="cursor-pointer text-slate-300">
              How to run a relay server
            </summary>
            <p className="mt-2">
              From this repo root, install <code>ws</code> and run the relay:
            </p>
            <pre className="mt-1 overflow-x-auto rounded bg-slate-950 p-2 text-[11px] text-slate-200">{`npm install --no-save ws
node tools/sync-server.js`}</pre>
            <p className="mt-2">
              The relay binds to <code>ws://localhost:5180</code> by default. Two peers
              connecting to the same path (e.g. <code>/room/foo</code>) will receive each
              other's messages. The photo overlay is not synced; each peer loads its own.
            </p>
          </details>
        </div>
      </div>
    </div>
  );
};
