import type { TerrainKind, Vec2 } from "@/types/board";
import { circleToPolygon, polygonBounds, rectToPolygon } from "@/lib/geometry";

export type TerrainCategory =
  | "ruin"
  | "forest"
  | "industrial"
  | "natural"
  | "fortification";

export interface TerrainPreset {
  id: string;
  name: string;
  kind: TerrainKind;
  polygon: Vec2[];
  heightTier: 1 | 2 | 3 | 4;
  blocksLos: boolean;
  providesCover: boolean;
  category: TerrainCategory;
  area: number;
}

/** Approximate polygon area (shoelace, absolute value). */
const polygonArea = (polygon: Vec2[]): number => {
  let s = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
};

/** Build an L-shaped polygon (ruin footprint), centred on origin. */
const lShape = (w: number, h: number, cutW: number, cutH: number): Vec2[] => {
  return [
    { x: -w / 2, y: -h / 2 },
    { x: w / 2, y: -h / 2 },
    { x: w / 2, y: h / 2 - cutH },
    { x: w / 2 - cutW, y: h / 2 - cutH },
    { x: w / 2 - cutW, y: h / 2 },
    { x: -w / 2, y: h / 2 },
  ];
};

const preset = (
  id: string,
  name: string,
  kind: TerrainKind,
  category: TerrainCategory,
  polygon: Vec2[],
  heightTier: 1 | 2 | 3 | 4,
  blocksLos: boolean,
  providesCover: boolean,
): TerrainPreset => ({
  id,
  name,
  kind,
  polygon,
  heightTier,
  blocksLos,
  providesCover,
  category,
  area: polygonArea(polygon),
});

export const TERRAIN_PRESETS: TerrainPreset[] = [
  // Ruins (Imperial / Sector Imperialis)
  preset("ruin-large-l", "Imperial Ruin (large L)", "ruin", "ruin", lShape(10, 8, 4, 3), 3, true, true),
  preset("ruin-medium", "Imperial Ruin (medium)", "ruin", "ruin", rectToPolygon(8, 6), 3, true, true),
  preset("ruin-small", "Imperial Ruin (small)", "ruin", "ruin", rectToPolygon(5, 4), 2, true, true),
  preset("ruin-corner", "Ruin corner piece", "ruin", "ruin", rectToPolygon(6, 6), 2, true, true),
  preset("ruin-tower", "Imperial tower", "ruin", "ruin", rectToPolygon(4, 4), 4, true, true),
  preset("ruin-bastion", "Bastion (large)", "ruin", "ruin", rectToPolygon(9, 9), 4, true, true),
  preset("ruin-skyshield", "Skyshield landing pad", "ruin", "ruin", circleToPolygon(5, 24), 2, false, true),
  preset("ruin-statue", "Imperial statue", "ruin", "ruin", rectToPolygon(2, 2), 3, true, false),

  // Forests / woods
  preset("wood-large", "Large wood", "wood", "forest", circleToPolygon(4.5, 24), 2, false, true),
  preset("wood-medium", "Medium wood", "wood", "forest", circleToPolygon(3.5, 20), 2, false, true),
  preset("wood-small", "Small wood", "wood", "forest", circleToPolygon(2.5, 16), 2, false, true),
  preset("wood-grove", "Sacred grove", "wood", "forest", lShape(7, 6, 2, 2), 2, false, true),
  preset("wood-copse", "Copse", "wood", "forest", rectToPolygon(4, 3), 2, false, true),

  // Industrial
  preset("ind-fuelstack", "Fuel stack", "ruin", "industrial", circleToPolygon(2, 16), 4, true, true),
  preset("ind-pipework", "Pipework cluster", "ruin", "industrial", rectToPolygon(6, 3), 3, true, true),
  preset("ind-container-row", "Cargo container row", "ruin", "industrial", rectToPolygon(8, 2.5), 2, true, true),
  preset("ind-container-pair", "Cargo container pair", "ruin", "industrial", rectToPolygon(5, 2.5), 2, true, true),
  preset("ind-generatorium", "Generatorium", "ruin", "industrial", rectToPolygon(6, 6), 3, true, true),
  preset("ind-promethium", "Promethium silo", "ruin", "industrial", circleToPolygon(2.5, 16), 4, true, true),

  // Natural
  preset("hill-large", "Rocky hill (large)", "hill", "natural", circleToPolygon(4, 24), 2, false, true),
  preset("hill-medium", "Rocky hill", "hill", "natural", circleToPolygon(3, 20), 2, false, true),
  preset("crater-large", "Large crater", "obstacle", "natural", circleToPolygon(3, 20), 1, false, true),
  preset("crater-small", "Small crater", "obstacle", "natural", circleToPolygon(2, 16), 1, false, true),
  preset("rock-cluster", "Rock cluster", "obstacle", "natural", rectToPolygon(3, 2), 2, true, true),

  // Fortifications
  preset("fort-aegis", "Aegis defence line", "barricade", "fortification", rectToPolygon(6, 0.5), 1, false, true),
  preset("fort-aegis-short", "Aegis line (short)", "barricade", "fortification", rectToPolygon(4, 0.5), 1, false, true),
  preset("fort-tanktrap", "Tank trap row", "obstacle", "fortification", rectToPolygon(4, 1), 1, false, true),
  preset("fort-sandbags", "Sandbag emplacement", "barricade", "fortification", lShape(5, 4, 2, 2), 1, false, true),
  preset("fort-wall", "Fortified wall", "wall", "fortification", rectToPolygon(6, 0.5), 2, true, true),
  preset("fort-wall-short", "Short wall", "wall", "fortification", rectToPolygon(4, 0.5), 2, true, true),
  preset("fort-hedge", "Hedge", "hedge", "fortification", rectToPolygon(5, 0.4), 1, false, true),

  // Objective markers (40mm round)
  preset("objective", "Objective marker", "objective-marker", "natural", circleToPolygon(0.787, 16), 1, false, false),
];

export const TERRAIN_PRESET_INDEX: Record<string, TerrainPreset> = Object.fromEntries(
  TERRAIN_PRESETS.map((p) => [p.id, p]),
);

export interface PresetFootprint {
  widthIn: number;
  heightIn: number;
}

/** Returns the AABB extents of a preset, used by the generator. */
export const presetFootprint = (preset: TerrainPreset): PresetFootprint => {
  const bounds = polygonBounds(preset.polygon);
  return {
    widthIn: bounds.maxX - bounds.minX,
    heightIn: bounds.maxY - bounds.minY,
  };
};

export type GeneratorStyle = "ruins-heavy" | "mixed" | "forest" | "industrial";

export const STYLE_WEIGHTS: Record<GeneratorStyle, Partial<Record<TerrainCategory, number>>> = {
  "ruins-heavy": { ruin: 5, industrial: 2, fortification: 1, natural: 1, forest: 0.5 },
  mixed: { ruin: 2, industrial: 2, forest: 2, natural: 1, fortification: 1 },
  forest: { forest: 5, natural: 2, ruin: 0.5, fortification: 0.5, industrial: 0.25 },
  industrial: { industrial: 5, ruin: 2, fortification: 1, natural: 0.5, forest: 0.25 },
};
