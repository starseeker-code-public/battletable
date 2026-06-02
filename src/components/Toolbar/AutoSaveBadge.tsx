import { useEffect, useState } from "react";
import { useAutoSaveStatusStore } from "@/store/autoSaveStatusStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useReducedMotion } from "@/lib/useReducedMotion";

const formatRelative = (ts: number, now: number): string => {
  const seconds = Math.max(0, Math.round((now - ts) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(ts).toLocaleString();
};

export const AutoSaveBadge = () => {
  const enabled = useSettingsStore((s) => s.autoSaveEnabled);
  const status = useAutoSaveStatusStore((s) => s.status);
  const lastSavedAt = useAutoSaveStatusStore((s) => s.lastSavedAt);
  const errorMessage = useAutoSaveStatusStore((s) => s.errorMessage);

  // Tick the "Ns ago" readout. Users with `prefers-reduced-motion: reduce`
  // see a 30 s tick (and a different label) instead of the chatty 1 s update.
  const reducedMotion = useReducedMotion();
  const tickInterval = reducedMotion ? 30_000 : 1_000;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => setNow(Date.now()), tickInterval);
    return () => window.clearInterval(id);
  }, [enabled, tickInterval]);

  if (!enabled) return null;

  if (status === "error") {
    return (
      <span
        className="rounded bg-red-900/60 px-2 py-0.5 text-[11px] text-red-200"
        title={errorMessage ?? "Auto-save failed"}
        data-testid="autosave-badge"
        data-status="error"
      >
        Auto-save failed
      </span>
    );
  }
  if (status === "saving") {
    return (
      <span
        className="rounded bg-slate-700 px-2 py-0.5 text-[11px] text-slate-200"
        data-testid="autosave-badge"
        data-status="saving"
      >
        Saving…
      </span>
    );
  }
  if (lastSavedAt != null) {
    return (
      <span
        className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400"
        title={new Date(lastSavedAt).toLocaleString()}
        data-testid="autosave-badge"
        data-status="saved"
      >
        Auto-saved {formatRelative(lastSavedAt, now)}
      </span>
    );
  }
  return (
    <span
      className="rounded bg-slate-800/60 px-2 py-0.5 text-[11px] text-slate-500"
      data-testid="autosave-badge"
      data-status="idle"
    >
      Auto-save on
    </span>
  );
};
