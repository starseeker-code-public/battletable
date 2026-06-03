import { useCanvasStore } from "@/store/canvasStore";
import type { CanvasTool, BoardSize, RulesEdition } from "@/types/board";
import { EDITION_LABEL, RULES_EDITIONS } from "@/data/rules";
import { ToolButton } from "./ToolButton";
import { AutoSaveBadge } from "./AutoSaveBadge";

const TOOLS: Array<{ value: CanvasTool; label: string; hint: string }> = [
  { value: "select", label: "Sel", hint: "Select / move (V)" },
  { value: "place-token", label: "Tok", hint: "Place token (T)" },
  { value: "place-terrain", label: "Ter", hint: "Place terrain (R)" },
  { value: "measure", label: "Mea", hint: "Measure distance (M)" },
  { value: "los", label: "LOS", hint: "Line of sight (L)" },
  { value: "shoot", label: "Sht", hint: "What can shoot what (S)" },
  { value: "pan", label: "Pan", hint: "Pan board (H)" },
];

const BOARD_SIZES: Array<{ value: BoardSize; label: string }> = [
  { value: "60x44", label: "Strike Force 60×44" },
  { value: "60x48", label: "60×48 (legacy)" },
  { value: "44x30", label: "Narrative 44×30" },
  { value: "22x30", label: "Combat Patrol 22×30" },
];

interface Props {
  onSave: () => void;
  onLoad: () => void;
  onNew: () => void;
  onExport: () => void;
  onImport: () => void;
  onExportPng: () => void;
  onGenerator: () => void;
  onRoster: () => void;
  onMission: () => void;
  onBackground: () => void;
  onSync: () => void;
  syncStatus: "disconnected" | "connecting" | "connected" | "error";
}

export const Toolbar = ({
  onSave,
  onLoad,
  onNew,
  onExport,
  onImport,
  onExportPng,
  onGenerator,
  onRoster,
  onMission,
  onBackground,
  onSync,
  syncStatus,
}: Props) => {
  const tool = useCanvasStore((s) => s.tool);
  const setTool = useCanvasStore((s) => s.setTool);
  const zoom = useCanvasStore((s) => s.zoom);
  const setZoom = useCanvasStore((s) => s.setZoom);
  const showGrid = useCanvasStore((s) => s.showGrid);
  const setShowGrid = useCanvasStore((s) => s.setShowGrid);
  const snapToGrid = useCanvasStore((s) => s.snapToGrid);
  const setSnapToGrid = useCanvasStore((s) => s.setSnapToGrid);
  const boardConfig = useCanvasStore((s) => s.boardConfig);
  const setBoardSize = useCanvasStore((s) => s.setBoardSize);
  const setBoardName = useCanvasStore((s) => s.setBoardName);
  const setRulesEdition = useCanvasStore((s) => s.setRulesEdition);
  const undo = useCanvasStore((s) => s.undo);
  const redo = useCanvasStore((s) => s.redo);
  const historyIndex = useCanvasStore((s) => s.historyIndex);
  const history = useCanvasStore((s) => s.history);
  const selectedTokenIds = useCanvasStore((s) => s.selectedTokenIds);
  const selectedTerrainIds = useCanvasStore((s) => s.selectedTerrainIds);
  const deleteTokens = useCanvasStore((s) => s.deleteTokens);
  const deleteTerrain = useCanvasStore((s) => s.deleteTerrain);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;
  const hasSelection = selectedTokenIds.length > 0 || selectedTerrainIds.length > 0;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-200">
      <input
        value={boardConfig.name}
        onChange={(e) => setBoardName(e.target.value)}
        className="w-44 rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 outline-none ring-1 ring-slate-700 focus:ring-amber-400"
        aria-label="Board name"
      />
      <AutoSaveBadge />
      <select
        value={boardConfig.size}
        onChange={(e) => setBoardSize(e.target.value as BoardSize)}
        className="rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700"
        aria-label="Board size"
      >
        {BOARD_SIZES.map((b) => (
          <option key={b.value} value={b.value}>
            {b.label}
          </option>
        ))}
      </select>
      <select
        value={boardConfig.rulesEdition}
        onChange={(e) => setRulesEdition(e.target.value as RulesEdition)}
        className="rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700"
        aria-label="Rules edition"
        title="Which edition's rule constants (objective range, deep-strike, charge) apply"
      >
        {RULES_EDITIONS.map((e) => (
          <option key={e} value={e}>
            {EDITION_LABEL[e]}
          </option>
        ))}
      </select>

      <div className="mx-1 h-6 w-px bg-slate-700" />

      {TOOLS.map((t) => (
        <ToolButton
          key={t.value}
          active={tool === t.value}
          onClick={() => setTool(t.value)}
          title={t.hint}
        >
          {t.label}
        </ToolButton>
      ))}

      <div className="mx-1 h-6 w-px bg-slate-700" />

      <ToolButton onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
        ↶
      </ToolButton>
      <ToolButton onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
        ↷
      </ToolButton>
      <ToolButton
        onClick={() => {
          if (selectedTokenIds.length) deleteTokens(selectedTokenIds);
          if (selectedTerrainIds.length) deleteTerrain(selectedTerrainIds);
        }}
        disabled={!hasSelection}
        title="Delete selection (Del)"
      >
        🗑
      </ToolButton>

      <div className="mx-1 h-6 w-px bg-slate-700" />

      <ToolButton onClick={() => setZoom(zoom * 0.85)} title="Zoom out">
        −
      </ToolButton>
      <span className="w-12 text-center text-xs tabular-nums text-slate-400">
        {Math.round(zoom * 100)}%
      </span>
      <ToolButton onClick={() => setZoom(zoom * 1.15)} title="Zoom in">
        +
      </ToolButton>
      <ToolButton onClick={() => setZoom(1)} title="Reset zoom">
        Fit
      </ToolButton>

      <div className="mx-1 h-6 w-px bg-slate-700" />

      <label className="flex items-center gap-1 text-xs">
        <input
          type="checkbox"
          checked={showGrid}
          onChange={(e) => setShowGrid(e.target.checked)}
          className="accent-amber-500"
        />
        Grid
      </label>
      <label className="flex items-center gap-1 text-xs">
        <input
          type="checkbox"
          checked={snapToGrid}
          onChange={(e) => setSnapToGrid(e.target.checked)}
          className="accent-amber-500"
        />
        Snap
      </label>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onNew}
          title="Clear the canvas and start a fresh untitled board"
          aria-label="New board"
          className="rounded-md bg-slate-800 px-2 py-1 text-xs hover:bg-slate-700"
        >
          New
        </button>
        <button
          type="button"
          onClick={onGenerator}
          title="Generate a balanced, randomised terrain layout"
          aria-label="Open battlefield generator"
          className="rounded-md bg-amber-600 px-2 py-1 text-xs text-slate-50 hover:bg-amber-500"
        >
          Generate
        </button>
        <button
          type="button"
          onClick={onMission}
          title="Apply a deployment map and pick a primary mission"
          aria-label="Open mission dialog"
          className="rounded-md bg-cyan-600 px-2 py-1 text-xs text-slate-50 hover:bg-cyan-500"
        >
          Mission
        </button>
        <button
          type="button"
          onClick={onBackground}
          title="Import a photo of your real board and calibrate inches-to-pixels"
          aria-label="Open photo overlay"
          className="rounded-md bg-indigo-600 px-2 py-1 text-xs text-slate-50 hover:bg-indigo-500"
        >
          Photo
        </button>
        <button
          type="button"
          onClick={onSync}
          className={[
            "rounded-md px-2 py-1 text-xs text-slate-50",
            syncStatus === "connected"
              ? "bg-emerald-600 hover:bg-emerald-500"
              : syncStatus === "connecting"
                ? "bg-amber-600 hover:bg-amber-500"
                : syncStatus === "error"
                  ? "bg-red-600 hover:bg-red-500"
                  : "bg-slate-700 hover:bg-slate-600",
          ].join(" ")}
          aria-label="Multiplayer sync"
          title={
            syncStatus === "connected"
              ? "Multiplayer: connected — click to manage the room"
              : syncStatus === "connecting"
                ? "Multiplayer: connecting — click to manage the room"
                : syncStatus === "error"
                  ? "Multiplayer: error — click to reconnect"
                  : "Multiplayer: disconnected — click to join or host a room"
          }
        >
          Sync
        </button>
        <button
          type="button"
          onClick={onRoster}
          title="Import a unit list from PP4 Roster and drop tokens onto the board"
          aria-label="Import roster"
          className="rounded-md bg-fuchsia-600 px-2 py-1 text-xs text-slate-50 hover:bg-fuchsia-500"
        >
          Roster
        </button>
        <button
          type="button"
          onClick={onSave}
          title="Save the current board to IndexedDB (with a name)"
          aria-label="Save board"
          className="rounded-md bg-emerald-600 px-2 py-1 text-xs text-slate-50 hover:bg-emerald-500"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onLoad}
          title="Open a previously saved board from IndexedDB"
          aria-label="Load board"
          className="rounded-md bg-sky-600 px-2 py-1 text-xs text-slate-50 hover:bg-sky-500"
        >
          Load
        </button>
        <button
          type="button"
          onClick={onExport}
          title="Copy the board as JSON to share or back up"
          aria-label="Export board as JSON"
          className="rounded-md bg-slate-800 px-2 py-1 text-xs hover:bg-slate-700"
        >
          Export
        </button>
        <button
          type="button"
          onClick={onImport}
          title="Paste exported JSON to restore a board"
          aria-label="Import board from JSON"
          className="rounded-md bg-slate-800 px-2 py-1 text-xs hover:bg-slate-700"
        >
          Import
        </button>
        <button
          type="button"
          onClick={onExportPng}
          title="Download a PNG snapshot of the current canvas"
          aria-label="Export canvas as PNG"
          className="rounded-md bg-slate-800 px-2 py-1 text-xs hover:bg-slate-700"
        >
          PNG
        </button>
      </div>
    </div>
  );
};
