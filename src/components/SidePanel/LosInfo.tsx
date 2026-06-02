import { useMemo } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import { computeLos } from "@/lib/los";

const STATUS_LABEL = {
  "fully-visible": "Fully visible",
  "partially-visible": "Partially visible",
  hidden: "Hidden",
} as const;

const STATUS_BADGE = {
  "fully-visible": "bg-emerald-600",
  "partially-visible": "bg-amber-500 text-slate-950",
  hidden: "bg-red-600",
} as const;

export const LosInfo = () => {
  const tokens = useCanvasStore((s) => s.tokens);
  const terrain = useCanvasStore((s) => s.terrain);
  const losFrom = useCanvasStore((s) => s.losFrom);
  const losTo = useCanvasStore((s) => s.losTo);
  const showLosRays = useCanvasStore((s) => s.showLosRays);
  const setShowLosRays = useCanvasStore((s) => s.setShowLosRays);
  const clearLos = useCanvasStore((s) => s.clearLos);

  const shooter = useMemo(
    () => (losFrom ? tokens.find((t) => t.id === losFrom) : undefined),
    [losFrom, tokens],
  );
  const target = useMemo(
    () => (losTo ? tokens.find((t) => t.id === losTo) : undefined),
    [losTo, tokens],
  );

  const result = useMemo(() => {
    if (!shooter || !target || shooter.id === target.id) return null;
    return computeLos(shooter, target, terrain);
  }, [shooter, target, terrain]);

  return (
    <div className="space-y-3 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Line of sight
      </h3>

      <ol className="space-y-1 text-xs">
        <li className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
            1
          </span>
          {shooter ? (
            <span className="text-slate-200">Shooter: {shooter.unitName}</span>
          ) : (
            <span className="text-slate-400">Click the shooting model.</span>
          )}
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
            2
          </span>
          {target ? (
            <span className="text-slate-200">Target: {target.unitName}</span>
          ) : (
            <span className="text-slate-400">Click the target model.</span>
          )}
        </li>
      </ol>

      {result ? (
        <div className="space-y-2 rounded-md bg-slate-800/70 p-2">
          <div className="flex items-center gap-2">
            <span
              className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase text-white ${STATUS_BADGE[result.status]}`}
            >
              {STATUS_LABEL[result.status]}
            </span>
            <span className="text-xs tabular-nums text-slate-300">
              {result.visibleCount}/{result.total} rays clear
            </span>
          </div>
          {result.status === "partially-visible" ? (
            <div className="text-[11px] text-slate-400">
              {result.blockedCount} of {result.total} rays blocked by terrain.
            </div>
          ) : null}
        </div>
      ) : (
        <p className="rounded-md bg-slate-800/60 px-2 py-1 text-xs text-slate-400">
          Pick two different tokens to compute line of sight.
        </p>
      )}

      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={showLosRays}
          onChange={(e) => setShowLosRays(e.target.checked)}
          className="accent-amber-500"
        />
        Show LOS rays on canvas
      </label>

      <button
        type="button"
        onClick={clearLos}
        disabled={!losFrom && !losTo}
        className="w-full rounded-md bg-slate-700 px-2 py-1 text-xs hover:bg-slate-600 disabled:opacity-50"
      >
        Clear selection
      </button>
    </div>
  );
};
