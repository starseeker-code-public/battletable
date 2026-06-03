import RBush from "rbush";
import type { WorldTerrain } from "./intersection";
import type { Vec2 } from "@/types/board";

interface BushItem extends WorldTerrain {
  /** rbush relies on these names */
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export class TerrainBush extends RBush<BushItem> {}

export const buildTerrainIndex = (items: WorldTerrain[]): TerrainBush => {
  const bush = new TerrainBush();
  bush.load(items as BushItem[]);
  return bush;
};

export const queryAlongSegment = (
  bush: TerrainBush,
  a: Vec2,
  b: Vec2,
): WorldTerrain[] => {
  return bush.search({
    minX: Math.min(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxX: Math.max(a.x, b.x),
    maxY: Math.max(a.y, b.y),
  });
};
