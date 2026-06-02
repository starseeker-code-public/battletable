import { useCanvasStore } from "@/store/canvasStore";
import { PlaceTokenForm } from "./PlaceTokenForm";
import { PlaceTerrainForm } from "./PlaceTerrainForm";
import { TokenInspector } from "./TokenInspector";
import { TerrainInspector } from "./TerrainInspector";
import { MeasureInfo } from "./MeasureInfo";
import { LosInfo } from "./LosInfo";
import { ShootInfo } from "./ShootInfo";
import { MissionWidget } from "./MissionWidget";

interface Props {
  onOpenMissionDialog: () => void;
}

export const SidePanel = ({ onOpenMissionDialog }: Props) => {
  const tool = useCanvasStore((s) => s.tool);
  const hasTokenSelection = useCanvasStore((s) => s.selectedTokenIds.length > 0);
  const hasTerrainSelection = useCanvasStore((s) => s.selectedTerrainIds.length > 0);

  return (
    <aside className="flex w-72 shrink-0 flex-col gap-4 overflow-y-auto border-l border-slate-800 bg-slate-900/80 p-3">
      <MissionWidget onOpenMissionDialog={onOpenMissionDialog} />

      {tool === "place-token" && <PlaceTokenForm />}
      {tool === "place-terrain" && <PlaceTerrainForm />}
      {tool === "measure" && <MeasureInfo />}
      {tool === "los" && <LosInfo />}
      {tool === "shoot" && <ShootInfo />}

      {hasTokenSelection && <TokenInspector />}
      {hasTerrainSelection && <TerrainInspector />}

      {tool === "select" && !hasTokenSelection && !hasTerrainSelection && (
        <div className="rounded-md bg-slate-800/60 p-3 text-xs text-slate-400">
          <p className="mb-1 font-semibold text-slate-300">Tip</p>
          <p>
            Pick a tool from the toolbar, or click a token/terrain piece to inspect it.
            Tokens can be dragged in <em>Select</em> mode; the path turns red if it exceeds
            the unit's movement.
          </p>
        </div>
      )}
    </aside>
  );
};
