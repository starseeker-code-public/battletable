import { useCanvasStore } from "@/store/canvasStore";
import {
  DEPLOYMENT_MAPS,
  PRIMARY_MISSIONS,
  type DeploymentMap,
  type PrimaryMission,
} from "@/data/missions";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const MissionDialog = ({ open, onClose }: Props) => {
  const applyDeployment = useCanvasStore((s) => s.applyDeployment);
  const clearDeployment = useCanvasStore((s) => s.clearDeployment);
  const setActivePrimary = useCanvasStore((s) => s.setActivePrimary);
  const activeDeploymentId = useCanvasStore((s) => s.activeDeploymentId);
  const activePrimaryId = useCanvasStore((s) => s.activePrimaryId);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-[760px] flex-col overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
          <h2 className="text-sm font-semibold text-slate-100">Mission</h2>
          <div className="flex items-center gap-2">
            {activeDeploymentId ? (
              <button
                type="button"
                onClick={() => {
                  clearDeployment();
                }}
                className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700"
              >
                Clear deployment
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="text-slate-400 hover:text-slate-200"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-2 divide-x divide-slate-800 overflow-hidden">
          <div className="flex min-h-0 flex-col overflow-y-auto px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Deployment map
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Applies a deployment overlay and 5 standard objectives to the current board.
              The board is switched to the map's target size if it doesn't already match.
            </p>
            <ul className="mt-3 space-y-2">
              {DEPLOYMENT_MAPS.map((m) => (
                <DeploymentRow
                  key={m.id}
                  map={m}
                  active={m.id === activeDeploymentId}
                  onApply={() => {
                    applyDeployment(m.id);
                  }}
                />
              ))}
            </ul>
          </div>

          <div className="flex min-h-0 flex-col overflow-y-auto px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Primary mission
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Annotates the board state. BattleTable doesn't score — this is a reference for
              what the primary asks for so you can plan around it.
            </p>
            <ul className="mt-3 space-y-2">
              {PRIMARY_MISSIONS.map((p) => (
                <PrimaryRow
                  key={p.id}
                  primary={p}
                  active={p.id === activePrimaryId}
                  onSelect={() => setActivePrimary(activePrimaryId === p.id ? null : p.id)}
                />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

const DeploymentRow = ({
  map,
  active,
  onApply,
}: {
  map: DeploymentMap;
  active: boolean;
  onApply: () => void;
}) => (
  <li
    className={[
      "rounded-md border p-2",
      active ? "border-amber-500 bg-amber-500/10" : "border-slate-800 bg-slate-800/40",
    ].join(" ")}
  >
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-slate-100">{map.name}</span>
      <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-300">
        {map.boardSize}
      </span>
      {active ? (
        <span className="ml-auto rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-950">
          Active
        </span>
      ) : null}
    </div>
    <p className="mt-1 text-xs text-slate-400">{map.description}</p>
    <div className="mt-2 flex justify-end">
      <button
        type="button"
        onClick={onApply}
        className="rounded-md bg-sky-600 px-3 py-1 text-xs text-white hover:bg-sky-500"
      >
        {active ? "Re-apply" : "Apply"}
      </button>
    </div>
  </li>
);

const PrimaryRow = ({
  primary,
  active,
  onSelect,
}: {
  primary: PrimaryMission;
  active: boolean;
  onSelect: () => void;
}) => (
  <li
    className={[
      "cursor-pointer rounded-md border p-2 transition-colors",
      active
        ? "border-amber-500 bg-amber-500/10"
        : "border-slate-800 bg-slate-800/40 hover:bg-slate-800",
    ].join(" ")}
    onClick={onSelect}
  >
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-slate-100">{primary.name}</span>
      <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-300">
        {primary.shortName}
      </span>
      {active ? (
        <span className="ml-auto rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-950">
          Picked
        </span>
      ) : null}
    </div>
    <p className="mt-1 text-xs text-slate-400">{primary.description}</p>
  </li>
);
