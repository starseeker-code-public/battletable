import { useCanvasStore } from "@/store/canvasStore";
import { DEPLOYMENT_MAP_INDEX, PRIMARY_INDEX } from "@/data/missions";

interface Props {
  onOpenMissionDialog: () => void;
}

export const MissionWidget = ({ onOpenMissionDialog }: Props) => {
  const activeDeploymentId = useCanvasStore((s) => s.activeDeploymentId);
  const activePrimaryId = useCanvasStore((s) => s.activePrimaryId);
  const showObjectiveRanges = useCanvasStore((s) => s.showObjectiveRanges);
  const setShowObjectiveRanges = useCanvasStore((s) => s.setShowObjectiveRanges);
  const clearDeployment = useCanvasStore((s) => s.clearDeployment);
  const deepStrikeSide = useCanvasStore((s) => s.deepStrikeSide);
  const setDeepStrikeSide = useCanvasStore((s) => s.setDeepStrikeSide);

  const deployment = activeDeploymentId
    ? DEPLOYMENT_MAP_INDEX[activeDeploymentId]
    : undefined;
  const primary = activePrimaryId ? PRIMARY_INDEX[activePrimaryId] : undefined;

  return (
    <div className="space-y-3 rounded-md bg-slate-900/60 p-3 text-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Mission
        </h3>
        <button
          type="button"
          onClick={onOpenMissionDialog}
          className="rounded-md bg-cyan-600 px-2 py-0.5 text-[11px] text-white hover:bg-cyan-500"
        >
          Pick…
        </button>
      </div>

      {deployment ? (
        <div className="rounded-md bg-slate-800/70 p-2">
          <div className="text-xs uppercase tracking-wider text-slate-500">Deployment</div>
          <div className="text-sm font-semibold text-slate-100">{deployment.name}</div>
          <button
            type="button"
            onClick={clearDeployment}
            className="mt-1 text-[11px] text-slate-400 underline hover:text-slate-200"
          >
            Clear
          </button>
        </div>
      ) : (
        <p className="rounded-md bg-slate-800/60 px-2 py-1 text-xs text-slate-400">
          No deployment overlay applied.
        </p>
      )}

      {primary ? (
        <div className="rounded-md bg-slate-800/70 p-2">
          <div className="text-xs uppercase tracking-wider text-slate-500">Primary</div>
          <div className="text-sm font-semibold text-slate-100">{primary.name}</div>
          <p className="mt-1 text-[11px] text-slate-400">{primary.description}</p>
        </div>
      ) : null}

      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={showObjectiveRanges}
          onChange={(e) => setShowObjectiveRanges(e.target.checked)}
          className="accent-amber-500"
        />
        Show objective control range (3")
      </label>

      <div>
        <span className="text-xs text-slate-400">Deep-strike exclusion (9")</span>
        <div className="mt-1 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setDeepStrikeSide(null)}
            className={[
              "rounded-md px-2 py-1 text-[11px]",
              deepStrikeSide === null
                ? "bg-slate-700 text-slate-100"
                : "bg-slate-800 text-slate-400 hover:bg-slate-700",
            ].join(" ")}
          >
            Off
          </button>
          <button
            type="button"
            onClick={() => setDeepStrikeSide("blue")}
            className={[
              "rounded-md px-2 py-1 text-[11px]",
              deepStrikeSide === "blue"
                ? "bg-blue-600 text-white"
                : "bg-slate-800 text-slate-400 hover:bg-slate-700",
            ].join(" ")}
          >
            From blue
          </button>
          <button
            type="button"
            onClick={() => setDeepStrikeSide("red")}
            className={[
              "rounded-md px-2 py-1 text-[11px]",
              deepStrikeSide === "red"
                ? "bg-red-600 text-white"
                : "bg-slate-800 text-slate-400 hover:bg-slate-700",
            ].join(" ")}
          >
            From red
          </button>
        </div>
      </div>
    </div>
  );
};
