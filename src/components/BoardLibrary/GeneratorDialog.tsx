import { useCallback, useMemo, useState } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import {
  DEFAULT_GENERATOR_PARAMS,
  generateBattlefield,
  type GeneratorParams,
} from "@/lib/generator";
import type { GeneratorStyle } from "@/data/terrainPresets";
import {
  TOURNAMENT_LAYOUTS,
  layoutToTerrain,
  type TournamentLayout,
} from "@/data/tournamentLayouts";
import { ulid } from "ulid";
import type { Terrain } from "@/types/board";

interface Props {
  open: boolean;
  onClose: () => void;
}

const STYLE_OPTIONS: Array<{ value: GeneratorStyle; label: string }> = [
  { value: "mixed", label: "Mixed (default)" },
  { value: "ruins-heavy", label: "Ruins-heavy (Sector Imperialis)" },
  { value: "forest", label: "Forests / jungle" },
  { value: "industrial", label: "Industrial / Sector Mechanicus" },
];

const layoutTerrain = (layout: TournamentLayout, boardId: string): Terrain[] => {
  return layoutToTerrain(layout, boardId).map((entry) => ({
    id: ulid(),
    boardId: entry.boardId,
    kind: entry.preset.kind,
    polygon: entry.preset.polygon.map((p) => ({ ...p })),
    position: entry.position,
    rotation: entry.rotation,
    heightTier: entry.preset.heightTier,
    blocksLos: entry.preset.blocksLos,
    providesCover: entry.preset.providesCover,
    label: entry.preset.name,
  }));
};

export const GeneratorDialog = ({ open, onClose }: Props) => {
  const boardConfig = useCanvasStore((s) => s.boardConfig);
  const replaceTerrain = useCanvasStore((s) => s.replaceTerrain);
  const setBoardSize = useCanvasStore((s) => s.setBoardSize);

  const [style, setStyle] = useState<GeneratorStyle>(DEFAULT_GENERATOR_PARAMS.style);
  const [density, setDensity] = useState(DEFAULT_GENERATOR_PARAMS.density);
  const [edgeClearance, setEdgeClearance] = useState(
    DEFAULT_GENERATOR_PARAMS.edgeClearanceIn,
  );
  const [symmetric, setSymmetric] = useState(DEFAULT_GENERATOR_PARAMS.symmetric);
  const [seed, setSeed] = useState<number>(() => Math.floor(Math.random() * 1e9));
  const [tab, setTab] = useState<"generator" | "presets">("generator");

  const params = useMemo<GeneratorParams>(
    () => ({
      widthIn: boardConfig.widthIn,
      heightIn: boardConfig.heightIn,
      density,
      style,
      edgeClearanceIn: edgeClearance,
      maxQuadrantShare: DEFAULT_GENERATOR_PARAMS.maxQuadrantShare,
      symmetric,
      seed,
    }),
    [boardConfig.widthIn, boardConfig.heightIn, density, style, edgeClearance, symmetric, seed],
  );

  const handleGenerate = useCallback(() => {
    const outcome = generateBattlefield(boardConfig.id, params);
    replaceTerrain(outcome.terrain);
  }, [boardConfig.id, params, replaceTerrain]);

  const handleReroll = useCallback(() => {
    setSeed(Math.floor(Math.random() * 1e9));
  }, []);

  const handleApplyLayout = useCallback(
    (layout: TournamentLayout) => {
      if (layout.boardSize !== boardConfig.size) {
        // Layout coordinates are board-size-specific. Switch the board first
        // so pieces don't land outside the playable area.
        setBoardSize(layout.boardSize);
      }
      const terrain = layoutTerrain(layout, boardConfig.id);
      replaceTerrain(terrain);
    },
    [boardConfig.id, boardConfig.size, replaceTerrain, setBoardSize],
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-[640px] overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
          <h2 className="text-sm font-semibold text-slate-100">Battlefield generator</h2>
          <div className="flex items-center gap-2">
            <div className="flex rounded-md bg-slate-800">
              <button
                type="button"
                onClick={() => setTab("generator")}
                className={[
                  "rounded-md px-3 py-1 text-xs",
                  tab === "generator"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-slate-100",
                ].join(" ")}
              >
                Generate
              </button>
              <button
                type="button"
                onClick={() => setTab("presets")}
                className={[
                  "rounded-md px-3 py-1 text-xs",
                  tab === "presets"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-slate-100",
                ].join(" ")}
              >
                Tournament presets
              </button>
            </div>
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

        {tab === "generator" ? (
          <div className="space-y-3 px-4 py-3 text-sm">
            <p className="text-xs text-slate-400">
              Builds a balanced layout for the current board ({boardConfig.widthIn}×
              {boardConfig.heightIn}). Replaces all existing terrain. Tokens are kept.
            </p>

            <label className="block">
              <span className="text-xs text-slate-400">Style</span>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as GeneratorStyle)}
                className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 ring-1 ring-slate-700"
              >
                {STYLE_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-slate-400">
                Density: <span className="tabular-nums">{(density * 100).toFixed(0)}%</span>{" "}
                (GW target: 25–30%)
              </span>
              <input
                type="range"
                min={0.15}
                max={0.4}
                step={0.01}
                value={density}
                onChange={(e) => setDensity(Number(e.target.value))}
                className="mt-1 w-full accent-amber-500"
              />
            </label>

            <label className="block">
              <span className="text-xs text-slate-400">
                Edge clearance:{" "}
                <span className="tabular-nums">{edgeClearance.toFixed(1)}"</span>
              </span>
              <input
                type="range"
                min={3}
                max={12}
                step={0.5}
                value={edgeClearance}
                onChange={(e) => setEdgeClearance(Number(e.target.value))}
                className="mt-1 w-full accent-amber-500"
              />
            </label>

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={symmetric}
                onChange={(e) => setSymmetric(e.target.checked)}
                className="accent-amber-500"
              />
              Mirror layout across the centre (recommended for tournament play)
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="text-[11px] text-slate-500">Seed: {seed}</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleReroll}
                  className="rounded-md bg-slate-800 px-3 py-1 text-xs text-slate-200 hover:bg-slate-700"
                >
                  Reroll seed
                </button>
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="rounded-md bg-emerald-600 px-3 py-1 text-xs text-white hover:bg-emerald-500"
                >
                  Generate &amp; apply
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-h-[70vh] space-y-2 overflow-y-auto px-4 py-3">
            <p className="text-xs text-slate-400">
              Twelve GW Tournament Companion-style layouts. Picking one replaces existing
              terrain with the preset arrangement. The board is switched to the layout's
              target size if it doesn't already match.
            </p>
            <ul className="space-y-2">
              {TOURNAMENT_LAYOUTS.map((layout) => (
                <li
                  key={layout.id}
                  className="flex items-center justify-between gap-3 rounded-md bg-slate-800/60 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-100">
                        {layout.number}. {layout.name}
                      </span>
                      <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-300">
                        {layout.boardSize}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">{layout.description}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyLayout(layout)}
                    className="rounded-md bg-sky-600 px-3 py-1 text-xs text-white hover:bg-sky-500"
                  >
                    Apply
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
