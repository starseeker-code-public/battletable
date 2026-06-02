import { useCanvasStore } from "@/store/canvasStore";
import { TERRAIN_KIND_OPTIONS } from "@/data/factions";

export const TerrainInspector = () => {
  const ids = useCanvasStore((s) => s.selectedTerrainIds);
  const terrain = useCanvasStore((s) => s.terrain);
  const updateTerrain = useCanvasStore((s) => s.updateTerrain);
  const deleteTerrain = useCanvasStore((s) => s.deleteTerrain);
  const pushHistory = useCanvasStore((s) => s.pushHistory);

  if (ids.length === 0) return null;
  const item = terrain.find((t) => t.id === ids[0]);
  if (!item) return null;

  const kindLabel =
    TERRAIN_KIND_OPTIONS.find((o) => o.value === item.kind)?.label ?? item.kind;

  return (
    <div className="space-y-3 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Selected terrain
      </h3>
      <div className="rounded-md bg-slate-800/70 p-2">
        <div className="text-sm font-semibold text-slate-100">{kindLabel}</div>
        <div className="text-xs text-slate-400">
          Height tier {item.heightTier} ·{" "}
          {item.blocksLos ? "blocks LOS" : "see-through"} ·{" "}
          {item.providesCover ? "cover" : "no cover"}
        </div>
        <div className="text-[11px] tabular-nums text-slate-500">
          {item.position.x.toFixed(1)}", {item.position.y.toFixed(1)}" · {item.polygon.length}{" "}
          pts
        </div>
      </div>

      <label className="block">
        <span className="text-xs text-slate-400">Rotation</span>
        <input
          type="range"
          min={-180}
          max={180}
          step={5}
          value={item.rotation}
          onChange={(e) => updateTerrain(item.id, { rotation: Number(e.target.value) })}
          onPointerUp={() => pushHistory()}
          onKeyUp={() => pushHistory()}
          className="mt-1 w-full accent-amber-500"
        />
        <span className="text-xs tabular-nums text-slate-400">{item.rotation}°</span>
      </label>

      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={item.blocksLos}
            onChange={(e) => {
              updateTerrain(item.id, { blocksLos: e.target.checked });
              pushHistory();
            }}
            className="accent-amber-500"
          />
          Blocks LOS
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={item.providesCover}
            onChange={(e) => {
              updateTerrain(item.id, { providesCover: e.target.checked });
              pushHistory();
            }}
            className="accent-amber-500"
          />
          Provides cover
        </label>
      </div>

      <button
        type="button"
        onClick={() => deleteTerrain([item.id])}
        className="w-full rounded-md bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-500"
      >
        Delete terrain
      </button>
    </div>
  );
};
