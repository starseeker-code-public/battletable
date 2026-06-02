import { useMemo } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import type { TerrainKind, TerrainShapeKind } from "@/types/board";
import { TERRAIN_KIND_OPTIONS } from "@/data/factions";
import {
  TERRAIN_PRESETS,
  type TerrainCategory,
  type TerrainPreset,
} from "@/data/terrainPresets";

const SHAPES: Array<{ value: TerrainShapeKind; label: string }> = [
  { value: "rectangle", label: "Rect" },
  { value: "circle", label: "Circle" },
  { value: "polygon", label: "Polygon" },
  { value: "preset", label: "Preset" },
];

const HEIGHTS: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];

const CATEGORY_ORDER: TerrainCategory[] = [
  "ruin",
  "forest",
  "industrial",
  "natural",
  "fortification",
];

const groupByCategory = (
  presets: TerrainPreset[],
): Array<{ category: TerrainCategory; items: TerrainPreset[] }> => {
  const map = new Map<TerrainCategory, TerrainPreset[]>();
  for (const p of presets) {
    const list = map.get(p.category) ?? [];
    list.push(p);
    map.set(p.category, list);
  }
  return CATEGORY_ORDER.filter((c) => map.has(c)).map((c) => ({
    category: c,
    items: map.get(c)!,
  }));
};

const CATEGORY_LABEL: Record<TerrainCategory, string> = {
  ruin: "Ruins",
  forest: "Forests",
  industrial: "Industrial",
  natural: "Natural",
  fortification: "Fortifications",
};

export const PlaceTerrainForm = () => {
  const draft = useCanvasStore((s) => s.terrainDraft);
  const setDraft = useCanvasStore((s) => s.setTerrainDraft);

  const grouped = useMemo(() => groupByCategory(TERRAIN_PRESETS), []);

  return (
    <div className="space-y-3 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Place terrain
      </h3>

      <div>
        <span className="text-xs text-slate-400">Shape</span>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {SHAPES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setDraft({ shape: s.value })}
              className={[
                "rounded-md px-2 py-1 text-xs",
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

      {draft.shape === "preset" ? (
        <div className="space-y-2">
          <span className="text-xs text-slate-400">Library piece</span>
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-md bg-slate-900/40 p-1">
            {grouped.map(({ category, items }) => (
              <div key={category}>
                <div className="px-1 pt-1 text-[10px] uppercase tracking-wider text-slate-500">
                  {CATEGORY_LABEL[category]}
                </div>
                <ul className="mt-1 space-y-1">
                  {items.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setDraft({ presetId: p.id })}
                        className={[
                          "w-full rounded-md px-2 py-1 text-left text-xs",
                          draft.presetId === p.id
                            ? "bg-amber-500 text-slate-950"
                            : "bg-slate-800 text-slate-200 hover:bg-slate-700",
                        ].join(" ")}
                      >
                        <span className="font-semibold">{p.name}</span>
                        <span className="ml-2 text-[10px] text-slate-400">
                          {p.area.toFixed(1)} in² · tier {p.heightTier}
                          {p.blocksLos ? " · LOS" : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="rounded-md bg-slate-800/60 px-2 py-1 text-xs text-slate-400">
            Click on the board to drop the selected piece. LOS/cover/height come from the
            preset and can be tweaked from the terrain inspector after placing.
          </p>
        </div>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
};
