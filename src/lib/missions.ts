import { ulid } from "ulid";
import { BASE_SIZE_IN, type Terrain, type TerrainKind, type Vec2 } from "@/types/board";
import { circleToPolygon, polygonBounds } from "./geometry";
import type { DeploymentMap } from "@/data/missions";

// Objective markers in 10ed are 40mm rounds; derive radius from the single
// source of truth so the 11ed audit (see brief §16) only needs to change
// BASE_SIZE_IN if GW resizes them.
const OBJECTIVE_RADIUS_IN = BASE_SIZE_IN["40mm-round"].w / 2;

/**
 * Convert an absolute-coordinate polygon to a centroid + local polygon pair,
 * matching the Terrain storage convention (position + offset polygon).
 */
const toLocalPolygon = (
  worldPolygon: Vec2[],
): { position: Vec2; polygon: Vec2[] } => {
  const b = polygonBounds(worldPolygon);
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  return {
    position: { x: cx, y: cy },
    polygon: worldPolygon.map((p) => ({ x: p.x - cx, y: p.y - cy })),
  };
};

const makeTerrain = (
  boardId: string,
  kind: TerrainKind,
  worldPolygon: Vec2[],
  label: string,
  fillColor?: string,
  strokeColor?: string,
): Terrain => {
  const { position, polygon } = toLocalPolygon(worldPolygon);
  return {
    id: ulid(),
    boardId,
    kind,
    polygon,
    position,
    rotation: 0,
    heightTier: 1,
    blocksLos: false,
    providesCover: false,
    fillColor,
    strokeColor,
    label,
  };
};

const objectiveTerrain = (boardId: string, p: Vec2, idx: number): Terrain => ({
  id: ulid(),
  boardId,
  kind: "objective-marker",
  polygon: circleToPolygon(OBJECTIVE_RADIUS_IN, 24),
  position: { ...p },
  rotation: 0,
  heightTier: 1,
  blocksLos: false,
  providesCover: false,
  label: `Obj ${idx + 1}`,
});

/**
 * Translate a deployment map into the terrain pieces BattleTable needs to
 * render the mission: two deployment-zone overlays and five objective markers.
 */
export const missionToTerrain = (
  boardId: string,
  map: DeploymentMap,
): Terrain[] => {
  const out: Terrain[] = [];
  out.push(
    makeTerrain(
      boardId,
      "deployment-zone",
      map.blueZone,
      "Blue deployment",
      "rgba(37, 99, 235, 0.18)",
      "#2563eb",
    ),
  );
  out.push(
    makeTerrain(
      boardId,
      "deployment-zone",
      map.redZone,
      "Red deployment",
      "rgba(220, 38, 38, 0.18)",
      "#dc2626",
    ),
  );
  for (let i = 0; i < map.objectivePositions.length; i++) {
    out.push(objectiveTerrain(boardId, map.objectivePositions[i], i));
  }
  return out;
};

/** True for any terrain piece that's part of a mission overlay (cleared on re-apply). */
export const isMissionOverlay = (t: Terrain): boolean =>
  t.kind === "deployment-zone" ||
  t.kind === "no-mans-land" ||
  t.kind === "objective-marker";
