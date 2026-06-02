import type { Terrain, Vec2 } from "@/types/board";
import { ulid } from "ulid";
import {
  STYLE_WEIGHTS,
  TERRAIN_PRESETS,
  presetFootprint,
  type GeneratorStyle,
  type TerrainPreset,
} from "@/data/terrainPresets";
import { polygonBounds } from "./geometry";

export interface GeneratorParams {
  widthIn: number;
  heightIn: number;
  /** target fraction of the board covered with terrain (0.25 = 25%) */
  density: number;
  style: GeneratorStyle;
  /** min distance, in inches, from the board edge */
  edgeClearanceIn: number;
  /** max fraction of a single quadrant covered (0.25 = 25%) */
  maxQuadrantShare: number;
  /** force placements to be mirrored around the board centre */
  symmetric: boolean;
  seed?: number;
}

export const DEFAULT_GENERATOR_PARAMS: Omit<GeneratorParams, "widthIn" | "heightIn"> = {
  density: 0.27,
  style: "mixed",
  edgeClearanceIn: 6,
  maxQuadrantShare: 0.4,
  symmetric: true,
};

/** Simple seedable PRNG (mulberry32). */
const makeRng = (seed: number): (() => number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const pickWeighted = <T,>(items: T[], weights: number[], rand: () => number): T => {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return items[Math.floor(rand() * items.length)];
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
};

interface PlacedPiece {
  preset: TerrainPreset;
  position: Vec2;
  rotation: number;
  width: number;
  height: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const aabbOverlap = (a: PlacedPiece, b: PlacedPiece, gap = 0.25): boolean =>
  !(
    a.maxX + gap < b.minX ||
    a.minX > b.maxX + gap ||
    a.maxY + gap < b.minY ||
    a.minY > b.maxY + gap
  );

const quadrantOf = (
  p: Vec2,
  widthIn: number,
  heightIn: number,
): 0 | 1 | 2 | 3 => {
  const right = p.x >= widthIn / 2;
  const bottom = p.y >= heightIn / 2;
  if (!right && !bottom) return 0;
  if (right && !bottom) return 1;
  if (!right && bottom) return 2;
  return 3;
};

const computeAabb = (
  preset: TerrainPreset,
  position: Vec2,
  rotation: number,
): { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number } => {
  const r = (rotation * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of preset.polygon) {
    const wx = position.x + p.x * c - p.y * s;
    const wy = position.y + p.x * s + p.y * c;
    if (wx < minX) minX = wx;
    if (wy < minY) minY = wy;
    if (wx > maxX) maxX = wx;
    if (wy > maxY) maxY = wy;
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
};

const mirrorPosition = (p: Vec2, widthIn: number, heightIn: number): Vec2 => ({
  x: widthIn - p.x,
  y: heightIn - p.y,
});

const presetToTerrain = (
  boardId: string,
  preset: TerrainPreset,
  position: Vec2,
  rotation: number,
): Terrain => ({
  id: ulid(),
  boardId,
  kind: preset.kind,
  polygon: preset.polygon.map((p) => ({ ...p })),
  position,
  rotation,
  heightTier: preset.heightTier,
  blocksLos: preset.blocksLos,
  providesCover: preset.providesCover,
  label: preset.name,
});

interface SampleResult {
  preset: TerrainPreset;
  weight: number;
}

const sampleStyle = (style: GeneratorStyle, rand: () => number): SampleResult => {
  const weights = STYLE_WEIGHTS[style];
  const eligible = TERRAIN_PRESETS.filter((p) => p.kind !== "objective-marker");
  const w = eligible.map((p) => weights[p.category] ?? 0.1);
  const chosen = pickWeighted(eligible, w, rand);
  return { preset: chosen, weight: weights[chosen.category] ?? 0.1 };
};

const MAX_ATTEMPTS_PER_PIECE = 60;
const MAX_TOTAL_PIECES = 24;
/**
 * Maximum number of consecutive candidates that may be rejected for being
 * larger than the usable area before the generator bails. Prevents a runaway
 * loop on tiny boards / large edge-clearance where most presets cannot fit.
 */
const MAX_OVERSIZED_REJECTIONS = 200;

export interface GeneratorOutcome {
  terrain: Terrain[];
  targetAreaIn2: number;
  achievedAreaIn2: number;
  placedCount: number;
  attempts: number;
}

export const generateBattlefield = (
  boardId: string,
  params: GeneratorParams,
): GeneratorOutcome => {
  const { widthIn, heightIn, density, style, edgeClearanceIn, maxQuadrantShare, symmetric } =
    params;
  const seed = params.seed ?? Math.floor(Math.random() * 0xffffffff);
  const rand = makeRng(seed);

  const targetAreaIn2 = density * widthIn * heightIn;
  const quadrantArea = (widthIn * heightIn) / 4;
  const placed: PlacedPiece[] = [];
  const quadrantArea4 = [0, 0, 0, 0];
  let achievedAreaIn2 = 0;
  let attempts = 0;

  const tryPlace = (pres: TerrainPreset, position: Vec2, rotation: number): boolean => {
    const aabb = computeAabb(pres, position, rotation);
    if (
      aabb.minX < edgeClearanceIn ||
      aabb.minY < edgeClearanceIn ||
      aabb.maxX > widthIn - edgeClearanceIn ||
      aabb.maxY > heightIn - edgeClearanceIn
    ) {
      return false;
    }
    const piece: PlacedPiece = {
      preset: pres,
      position,
      rotation,
      width: aabb.width,
      height: aabb.height,
      minX: aabb.minX,
      minY: aabb.minY,
      maxX: aabb.maxX,
      maxY: aabb.maxY,
    };
    for (const existing of placed) {
      if (aabbOverlap(existing, piece)) return false;
    }
    const q = quadrantOf(position, widthIn, heightIn);
    if (quadrantArea4[q] + pres.area > quadrantArea * maxQuadrantShare) return false;
    placed.push(piece);
    quadrantArea4[q] += pres.area;
    achievedAreaIn2 += pres.area;
    return true;
  };

  let oversizedRejections = 0;
  while (achievedAreaIn2 < targetAreaIn2 && placed.length < MAX_TOTAL_PIECES) {
    const { preset: candidate } = sampleStyle(style, rand);
    const footprint = presetFootprint(candidate);
    const maxX = widthIn - edgeClearanceIn - footprint.widthIn / 2;
    const minX = edgeClearanceIn + footprint.widthIn / 2;
    const maxY = heightIn - edgeClearanceIn - footprint.heightIn / 2;
    const minY = edgeClearanceIn + footprint.heightIn / 2;
    if (maxX <= minX || maxY <= minY) {
      oversizedRejections++;
      if (oversizedRejections >= MAX_OVERSIZED_REJECTIONS) break;
      continue;
    }
    oversizedRejections = 0;

    let placedThisRound = false;
    for (let i = 0; i < MAX_ATTEMPTS_PER_PIECE; i++) {
      attempts++;
      const rotation = Math.floor(rand() * 8) * 45;
      const pos: Vec2 = {
        x: minX + rand() * (maxX - minX),
        y: minY + rand() * (maxY - minY),
      };
      const baseline = symmetric ? { x: pos.x, y: pos.y } : pos;
      const ok = tryPlace(candidate, baseline, rotation);
      if (!ok) continue;
      if (symmetric) {
        const mirror = mirrorPosition(baseline, widthIn, heightIn);
        // For odd-sized pieces near the centre, the mirror may overlap the original; try.
        if (!tryPlace(candidate, mirror, (rotation + 180) % 360)) {
          // roll back the original
          placed.pop();
          quadrantArea4[quadrantOf(baseline, widthIn, heightIn)] -= candidate.area;
          achievedAreaIn2 -= candidate.area;
          continue;
        }
      }
      placedThisRound = true;
      break;
    }
    if (!placedThisRound) {
      // give up on this candidate, but don't loop forever
      if (attempts > MAX_ATTEMPTS_PER_PIECE * MAX_TOTAL_PIECES * 2) break;
    }
  }

  const terrain = placed.map((p) =>
    presetToTerrain(boardId, p.preset, p.position, p.rotation),
  );

  return { terrain, targetAreaIn2, achievedAreaIn2, placedCount: terrain.length, attempts };
};

/** Returns true if a polygon (given in absolute coords) fits inside the board with clearance. */
export const polygonFitsBoard = (
  polygon: Vec2[],
  widthIn: number,
  heightIn: number,
  clearance: number,
): boolean => {
  const b = polygonBounds(polygon);
  return (
    b.minX >= clearance &&
    b.minY >= clearance &&
    b.maxX <= widthIn - clearance &&
    b.maxY <= heightIn - clearance
  );
};
