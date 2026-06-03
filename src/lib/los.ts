import { BASE_SIZE_IN, type Terrain, type Token, type Vec2 } from "@/types/board";
import { bakeTerrain, segmentIntersectsPolygon } from "./intersection";
import { buildTerrainIndex, queryAlongSegment, type TerrainBush } from "./spatial";

export const SAMPLE_COUNT = 9;

/**
 * Cache of the baked-and-indexed blocker geometry, keyed by the terrain array
 * reference. canvasStore replaces the `terrain` array on every mutation
 * (filter / spread), so a new identity reliably means "rebuild"; mouse-drag
 * recomputes on the same identity reuse the cache. The WeakMap lets GC
 * reclaim the entry when the old array is no longer referenced.
 *
 * INVARIANT — callers must NOT mutate a terrain array (or its members)
 * in place. The cache keys on identity, so an in-place edit will return a
 * stale index. canvasStore enforces this by always producing fresh arrays;
 * if you add a new caller path, do the same.
 */
const indexCache = new WeakMap<Terrain[], TerrainBush>();

const indexFor = (terrain: Terrain[]): TerrainBush => {
  const cached = indexCache.get(terrain);
  if (cached) return cached;
  const blockers = terrain.filter((t) => t.blocksLos).map(bakeTerrain);
  const built = buildTerrainIndex(blockers);
  indexCache.set(terrain, built);
  return built;
};

export interface LosRay {
  from: Vec2;
  to: Vec2;
  blocked: boolean;
  blockedBy?: string;
}

export interface LosResult {
  shooterId: string;
  targetId: string;
  rays: LosRay[];
  blockedCount: number;
  visibleCount: number;
  total: number;
  status: "fully-visible" | "partially-visible" | "hidden";
}

/**
 * Sample N points on the perimeter of a token's base footprint,
 * in world (board-inch) coordinates.
 */
export const sampleTokenPerimeter = (token: Token, count = SAMPLE_COUNT): Vec2[] => {
  const base = BASE_SIZE_IN[token.baseSize];
  const rx = base.w / 2;
  const ry = base.h / 2;
  const rot = (token.rotation * Math.PI) / 180;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const out: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const lx = Math.cos(t) * rx;
    const ly = Math.sin(t) * ry;
    out.push({
      x: token.position.x + lx * cosR - ly * sinR,
      y: token.position.y + lx * sinR + ly * cosR,
    });
  }
  return out;
};

/**
 * Compute base-to-base LOS between two tokens, casting `SAMPLE_COUNT^2` rays
 * and aggregating to a visibility status.
 */
export const computeLos = (
  shooter: Token,
  target: Token,
  terrain: Terrain[],
): LosResult => {
  const index = indexFor(terrain);

  const shooterPts = sampleTokenPerimeter(shooter);
  const targetPts = sampleTokenPerimeter(target);

  const rays: LosRay[] = [];
  let blockedCount = 0;

  for (const a of shooterPts) {
    for (const b of targetPts) {
      const candidates = queryAlongSegment(index, a, b);
      let blocked = false;
      let blockedBy: string | undefined;
      for (const piece of candidates) {
        if (segmentIntersectsPolygon(a, b, piece.polygon)) {
          blocked = true;
          blockedBy = piece.id;
          break;
        }
      }
      if (blocked) blockedCount++;
      rays.push({ from: a, to: b, blocked, blockedBy });
    }
  }

  const total = rays.length;
  const visibleCount = total - blockedCount;
  let status: LosResult["status"];
  if (visibleCount === 0) status = "hidden";
  else if (blockedCount === 0) status = "fully-visible";
  else status = "partially-visible";

  return {
    shooterId: shooter.id,
    targetId: target.id,
    rays,
    blockedCount,
    visibleCount,
    total,
    status,
  };
};
