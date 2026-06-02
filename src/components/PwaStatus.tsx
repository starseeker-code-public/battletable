import { useEffect, useState } from "react";

declare global {
  interface WindowEventMap {
    "battletable:pwa-ready": CustomEvent<{ offlineReady: boolean }>;
    "battletable:pwa-update": CustomEvent;
  }
}

/**
 * Surfaces the service worker lifecycle so the user knows when the app is
 * cached for offline use, and prompts to refresh when a new version is ready.
 */
export const PwaStatus = () => {
  const [offlineReady, setOfflineReady] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);

  useEffect(() => {
    const onReady = (e: CustomEvent<{ offlineReady: boolean }>) => {
      if (e.detail.offlineReady) {
        setOfflineReady(true);
        window.setTimeout(() => setOfflineReady(false), 4000);
      }
    };
    const onUpdate = () => setNeedsRefresh(true);
    window.addEventListener("battletable:pwa-ready", onReady);
    window.addEventListener("battletable:pwa-update", onUpdate);
    return () => {
      window.removeEventListener("battletable:pwa-ready", onReady);
      window.removeEventListener("battletable:pwa-update", onUpdate);
    };
  }, []);

  if (!offlineReady && !needsRefresh) return null;

  return (
    <div className="pointer-events-auto fixed bottom-3 right-3 z-50 max-w-xs rounded-md border border-slate-700 bg-slate-900/95 px-3 py-2 text-sm text-slate-100 shadow-lg">
      {needsRefresh ? (
        <div className="flex items-center justify-between gap-3">
          <span>A new version is available.</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded bg-emerald-600 px-2 py-0.5 text-xs text-white hover:bg-emerald-500"
          >
            Reload
          </button>
        </div>
      ) : (
        <span className="text-xs text-emerald-300">Offline ready — cached for the FLGS.</span>
      )}
    </div>
  );
};
