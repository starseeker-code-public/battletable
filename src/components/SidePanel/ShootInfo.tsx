import { useMemo } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import { computeTargeting, summariseTargeting } from "@/lib/targeting";

const STATUS_LABEL = {
  clear: "In LOS + range",
  "partial-los": "Partial LOS",
  "out-of-los": "Hidden by terrain",
  "out-of-range": "Out of range",
} as const;

const STATUS_BADGE = {
  clear: "bg-emerald-600 text-white",
  "partial-los": "bg-amber-500 text-slate-950",
  "out-of-los": "bg-red-600 text-white",
  "out-of-range": "bg-slate-600 text-slate-200",
} as const;

export const ShootInfo = () => {
  const tokens = useCanvasStore((s) => s.tokens);
  const terrain = useCanvasStore((s) => s.terrain);
  const shooterId = useCanvasStore((s) => s.shooterId);
  const setShooter = useCanvasStore((s) => s.setShooter);

  const shooter = shooterId ? tokens.find((t) => t.id === shooterId) : null;
  const results = useMemo(
    () => (shooter ? computeTargeting(shooter, tokens, terrain) : []),
    [shooter, tokens, terrain],
  );
  const summary = summariseTargeting(results);

  return (
    <div className="space-y-3 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        What can I shoot?
      </h3>

      {!shooter ? (
        <p className="rounded-md bg-slate-800/60 px-2 py-1 text-xs text-slate-400">
          Click a token to pick it as the shooter. Enemy tokens within weapon range will be
          checked for line of sight.
        </p>
      ) : (
        <>
          <div className="rounded-md bg-slate-800/70 p-2">
            <div className="text-sm font-semibold text-slate-100">{shooter.unitName}</div>
            <div className="text-xs text-slate-400">
              Range {shooter.weaponRange ?? 24}" · {shooter.side === "blue" ? "Blue" : "Red"}{" "}
              side
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 text-center text-[10px] uppercase tracking-wider">
            <Pill count={summary.clear} label="Clear" tone={STATUS_BADGE.clear} />
            <Pill count={summary.partial} label="Partial" tone={STATUS_BADGE["partial-los"]} />
            <Pill
              count={summary.outOfLos}
              label="Blocked"
              tone={STATUS_BADGE["out-of-los"]}
            />
            <Pill
              count={summary.outOfRange}
              label="No range"
              tone={STATUS_BADGE["out-of-range"]}
            />
          </div>

          {results.length === 0 ? (
            <p className="rounded-md bg-slate-800/60 px-2 py-1 text-xs text-slate-400">
              No enemy tokens on the board.
            </p>
          ) : (
            <ul className="max-h-72 space-y-1 overflow-y-auto pr-1 text-xs">
              {results
                .filter((r) => r.status !== "ally")
                .sort((a, b) => a.distanceIn - b.distanceIn)
                .map((r) => (
                  <li
                    key={r.target.id}
                    className="flex items-center gap-2 rounded-md bg-slate-800/60 px-2 py-1"
                  >
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${STATUS_BADGE[r.status as keyof typeof STATUS_BADGE]}`}
                    >
                      {STATUS_LABEL[r.status as keyof typeof STATUS_LABEL]}
                    </span>
                    <span className="truncate text-slate-200">{r.target.unitName}</span>
                    <span className="ml-auto tabular-nums text-slate-400">
                      {r.distanceIn.toFixed(1)}"
                    </span>
                  </li>
                ))}
            </ul>
          )}

          <button
            type="button"
            onClick={() => setShooter(null)}
            className="w-full rounded-md bg-slate-700 px-2 py-1 text-xs hover:bg-slate-600"
          >
            Clear shooter
          </button>
        </>
      )}
    </div>
  );
};

const Pill = ({
  count,
  label,
  tone,
}: {
  count: number;
  label: string;
  tone: string;
}) => (
  <div className="rounded-md bg-slate-800/60 px-1 py-1">
    <div className={`mx-auto inline-block rounded px-1.5 py-0.5 text-[10px] ${tone}`}>
      {count}
    </div>
    <div className="mt-0.5 text-[10px] text-slate-400">{label}</div>
  </div>
);
