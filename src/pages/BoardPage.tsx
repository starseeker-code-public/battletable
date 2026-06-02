import { useCallback, useEffect, useRef, useState } from "react";
import { BattleCanvas, type BattleCanvasHandle } from "@/components/Canvas/BattleCanvas";
import { Toolbar } from "@/components/Toolbar/Toolbar";
import { SidePanel } from "@/components/SidePanel/SidePanel";
import { SaveBoardDialog } from "@/components/BoardLibrary/SaveBoardDialog";
import { LoadBoardDialog } from "@/components/BoardLibrary/LoadBoardDialog";
import { ImportBoardDialog } from "@/components/BoardLibrary/ImportBoardDialog";
import { GeneratorDialog } from "@/components/BoardLibrary/GeneratorDialog";
import { RosterImportDialog } from "@/components/BoardLibrary/RosterImportDialog";
import { MissionDialog } from "@/components/BoardLibrary/MissionDialog";
import { BackgroundImageDialog } from "@/components/BoardLibrary/BackgroundImageDialog";
import { SyncDialog } from "@/components/BoardLibrary/SyncDialog";
import { useSyncStore } from "@/store/syncStore";
import { useCanvasStore } from "@/store/canvasStore";
import { serializeBoard, useSavedBoardsStore } from "@/store/savedBoardsStore";
import type { SavedBoard } from "@/types/board";
import { stageThumbnail } from "@/lib/thumbnail";

export const BoardPage = () => {
  const canvasRef = useRef<BattleCanvasHandle>(null);
  const boardConfig = useCanvasStore((s) => s.boardConfig);
  const tokens = useCanvasStore((s) => s.tokens);
  const terrain = useCanvasStore((s) => s.terrain);
  const background = useCanvasStore((s) => s.background);
  const undo = useCanvasStore((s) => s.undo);
  const redo = useCanvasStore((s) => s.redo);
  const resetBoard = useCanvasStore((s) => s.resetBoard);
  const loadBoardIntoCanvas = useCanvasStore((s) => s.loadBoard);
  const selectedTokenIds = useCanvasStore((s) => s.selectedTokenIds);
  const selectedTerrainIds = useCanvasStore((s) => s.selectedTerrainIds);
  const deleteTokens = useCanvasStore((s) => s.deleteTokens);
  const deleteTerrain = useCanvasStore((s) => s.deleteTerrain);
  const setTool = useCanvasStore((s) => s.setTool);

  const saveBoard = useSavedBoardsStore((s) => s.save);
  const removeBoard = useSavedBoardsStore((s) => s.remove);
  const boards = useSavedBoardsStore((s) => s.boards);

  const [saveOpen, setSaveOpen] = useState(false);
  const [loadOpen, setLoadOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [missionOpen, setMissionOpen] = useState(false);
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const syncStatus = useSyncStore((s) => s.status);

  const handleSave = useCallback(
    (name: string) => {
      const stage = canvasRef.current?.getStage() ?? null;
      const thumb = stageThumbnail(stage, { width: 200, height: 147 }) ?? undefined;
      void saveBoard(name, boardConfig, tokens, terrain, undefined, thumb, background);
      setSaveOpen(false);
    },
    [boardConfig, tokens, terrain, background, saveBoard],
  );

  const handleLoad = useCallback(
    (id: string) => {
      const board = boards.find((b) => b.id === id);
      if (!board) return;
      loadBoardIntoCanvas(board.config, board.tokens, board.terrain, board.background);
      setLoadOpen(false);
    },
    [boards, loadBoardIntoCanvas],
  );

  const handleExport = useCallback(() => {
    const payload: SavedBoard = {
      id: boardConfig.id,
      name: boardConfig.name,
      config: boardConfig,
      tokens,
      terrain,
      background: background ?? undefined,
      createdAt: boardConfig.createdAt,
      updatedAt: Date.now(),
    };
    const blob = new Blob([serializeBoard(payload)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = boardConfig.name.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();
    a.href = url;
    a.download = `${safeName || "board"}.btb.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [boardConfig, tokens, terrain, background]);

  const handleNew = useCallback(() => {
    if (tokens.length > 0 || terrain.length > 0) {
      if (!window.confirm("Discard current board and start a fresh one?")) return;
    }
    resetBoard(boardConfig.size, "Untitled board");
  }, [tokens.length, terrain.length, resetBoard, boardConfig.size]);

  const handleExportPng = useCallback(() => {
    const stage = canvasRef.current?.getStage();
    if (!stage) return;
    const dataUrl = stage.toDataURL({ pixelRatio: 2, mimeType: "image/png" });
    const a = document.createElement("a");
    const safeName = boardConfig.name.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() || "board";
    a.href = dataUrl;
    a.download = `${safeName}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [boardConfig.name]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedTokenIds.length) deleteTokens(selectedTokenIds);
        if (selectedTerrainIds.length) deleteTerrain(selectedTerrainIds);
      } else if (e.key === "v" || e.key === "V") setTool("select");
      else if (e.key === "t" || e.key === "T") setTool("place-token");
      else if (e.key === "r" || e.key === "R") setTool("place-terrain");
      else if (e.key === "m" || e.key === "M") setTool("measure");
      else if (e.key === "l" || e.key === "L") setTool("los");
      else if (e.key === "s" || e.key === "S") setTool("shoot");
      else if (e.key === "h" || e.key === "H") setTool("pan");
      else if (e.key === "o" || e.key === "O") setMissionOpen((v) => !v);
      else if (e.key === "p" || e.key === "P") setBackgroundOpen((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [redo, undo, selectedTokenIds, selectedTerrainIds, deleteTokens, deleteTerrain, setTool]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <Toolbar
        onSave={() => setSaveOpen(true)}
        onLoad={() => setLoadOpen(true)}
        onNew={handleNew}
        onExport={handleExport}
        onImport={() => setImportOpen(true)}
        onExportPng={handleExportPng}
        onGenerator={() => setGeneratorOpen(true)}
        onRoster={() => setRosterOpen(true)}
        onMission={() => setMissionOpen(true)}
        onBackground={() => setBackgroundOpen(true)}
        onSync={() => setSyncOpen(true)}
        syncStatus={syncStatus}
      />
      <div className="flex min-h-0 flex-1">
        <div className="flex min-h-0 flex-1 bg-slate-950">
          <BattleCanvas ref={canvasRef} />
        </div>
        <SidePanel onOpenMissionDialog={() => setMissionOpen(true)} />
      </div>

      <SaveBoardDialog
        open={saveOpen}
        defaultName={boardConfig.name}
        onConfirm={handleSave}
        onClose={() => setSaveOpen(false)}
      />
      <LoadBoardDialog
        open={loadOpen}
        onLoad={handleLoad}
        onDelete={removeBoard}
        onClose={() => setLoadOpen(false)}
      />
      <ImportBoardDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(id) => {
          handleLoad(id);
          setImportOpen(false);
        }}
      />
      <GeneratorDialog
        open={generatorOpen}
        onClose={() => setGeneratorOpen(false)}
      />
      <RosterImportDialog open={rosterOpen} onClose={() => setRosterOpen(false)} />
      <MissionDialog open={missionOpen} onClose={() => setMissionOpen(false)} />
      <BackgroundImageDialog
        open={backgroundOpen}
        onClose={() => setBackgroundOpen(false)}
      />
      <SyncDialog open={syncOpen} onClose={() => setSyncOpen(false)} />
    </div>
  );
};
