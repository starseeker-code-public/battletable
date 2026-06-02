import { useCanvasStore } from "@/store/canvasStore";
import type { TerrainKind, TerrainShapeKind } from "@/types/board";
import { TERRAIN_KIND_OPTIONS } from "@/data/factions";

const SHAPES: Array<{ value: TerrainShapeKind; label: string }> = [
  { value: "rectangle", label: "Rect" },
  { value: "circle", label: "Circle" },
  { value: "polygon", label: "Polygon" },
];

const HEIGHTS: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];

export const PlaceTerrainForm = () => {
  const draft = useCanvasStore((s) => s.terrainDraft);
  const setDraft = useCanvasStore((s) => s.setTerrainDraft);

  return (
    <div className="space-y-3 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Place terrain
      </h3>

      <label className="block">
        <span className="text-xs text-slate-400">Kind</span>
        <select
          value={draft.kind}
          onChange={(e) => setDraft({ kind: e.target.value as TerrainKind })}
          className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 ring-1 ring-slate-700"
        >
          {TERRAIN_KIND_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      <div>
        <span className="text-xs text-slate-400">Shape</span>
        <div className="mt-1 flex gap-2">
          {SHAPES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setDraft({ shape: s.value })}
              className={[
                "flex-1 rounded-md px-2 py-1 text-xs",
                draft.shape === s.value
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700",
              ].join(" ")}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="text-xs text-slate-400">Height tier</span>
        <div className="mt-1 flex gap-2">
          {HEIGHTS.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setDraft({ heightTier: h })}
              className={[
                "flex-1 rounded-md px-2 py-1 text-xs",
                draft.heightTier === h
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700",
              ].join(" ")}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={draft.blocksLos}
          onChange={(e) => setDraft({ blocksLos: e.target.checked })}
          className="accent-amber-500"
        />
        Blocks line of sight
      </label>
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={draft.providesCover}
          onChange={(e) => setDraft({ providesCover: e.target.checked })}
          className="accent-amber-500"
        />
        Provides cover
      </label>

      <p className="rounded-md bg-slate-800/60 px-2 py-1 text-xs text-slate-400">
        {draft.shape === "polygon"
          ? "Click to add points. Press Enter or click near the first point to close."
          : "Click on the board to place a default-sized piece."}
      </p>
    </div>
  );
};
