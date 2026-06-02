import { useCanvasStore } from "@/store/canvasStore";
import { vDistance } from "@/lib/geometry";

export const MeasureInfo = () => {
  const start = useCanvasStore((s) => s.measureStart);
  const end = useCanvasStore((s) => s.measureEnd);
  const distance = start && end ? vDistance(start, end) : null;

  return (
    <div className="space-y-2 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Measure</h3>
      <p className="text-xs text-slate-400">
        Click and drag on the board to draw a measurement line. Distances are in inches.
      </p>
      {distance != null ? (
        <div className="rounded-md bg-slate-800/70 px-2 py-1 text-base font-semibold tabular-nums text-amber-300">
          {distance.toFixed(2)}"
        </div>
      ) : null}
    </div>
  );
};
